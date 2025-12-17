import pandas as pd
import numpy as np
from fastapi import HTTPException
from sqlmodel import Session
from statsmodels.tsa.holtwinters import ExponentialSmoothing
from app.services.eda_service import get_dataframe

def generate_forecast(dataset_id: int, date_col: str, value_col: str, periods: int, session: Session):
    df = get_dataframe(dataset_id, session)
    
    if date_col not in df.columns or value_col not in df.columns:
        raise HTTPException(status_code=400, detail="Invalid columns")

    try:
        # 1. Prepare Data
        if date_col not in df.columns or value_col not in df.columns:
             raise HTTPException(status_code=400, detail=f"Columns not found. Available: {df.columns.tolist()}")

        print(f"DEBUG: Date Col '{date_col}' sample: {df[date_col].head().tolist()}")

        # Robust Date Parse
        # Try standard inference first
        df['temp_date'] = pd.to_datetime(df[date_col], errors='coerce')
        
        # If that filters too much, try dayfirst=True (common in international data)
        if df['temp_date'].notna().sum() < 5:
             print("DEBUG: Standard date parse failed, trying dayfirst=True")
             df['temp_date'] = pd.to_datetime(df[date_col], errors='coerce', dayfirst=True)
        
        # If still failing, maybe it's a year integer?
        if df['temp_date'].notna().sum() < 5:
             # Check if it looks like a year (4 digits)
             if pd.to_numeric(df[date_col], errors='coerce').between(1900, 2100).all():
                 print("DEBUG: Treating as Year integer")
                 df['temp_date'] = pd.to_datetime(df[date_col], format='%Y', errors='coerce')

        df[date_col] = df['temp_date']
        df.drop(columns=['temp_date'], inplace=True)

        df = df.dropna(subset=[date_col])
        df = df.sort_values(by=date_col)
        
        if df.empty:
             raise HTTPException(status_code=400, detail=f"No valid data after processing dates. Sample format: {df[date_col].head()}")

        # Force value column to numeric, carefully handling currency/text
        if df[value_col].dtype == object:
             print(f"DEBUG: Cleaning column '{value_col}'. Sample before: {df[value_col].head().tolist()}")
             # Aggressive clean: Keep only digits, dots, and minus sign
             # This handles "$1,200.50", "12%", "30kg" -> "1200.50", "12", "30"
             df[value_col] = df[value_col].astype(str).str.replace(r'[^\d\.\-]', '', regex=True)
             # Handle empty strings that might result (e.g. from just "$")
             df[value_col] = df[value_col].replace('', np.nan)
             print(f"DEBUG: Sample after clean: {df[value_col].head().tolist()}")
        
        df[value_col] = pd.to_numeric(df[value_col], errors='coerce')
        df = df.dropna(subset=[value_col]) # Drop non-numeric rows

        if df.empty:
             raise HTTPException(status_code=400, detail="Value column contains no valid numbers")

        if df.empty:
             raise HTTPException(status_code=400, detail="Value column contains no valid numbers")

        # Set index
        df.set_index(date_col, inplace=True)
        
        # Strategy: Try Daily Resampling -> Fallback to Raw Data if too few points
        try:
            # Attempt Daily
            ts_daily = df[value_col].resample('D').mean().interpolate()
            # If daily collapsing reduces data too much (e.g. all intra-day data), ignore it
            if len(ts_daily) >= 10:
                ts_data = ts_daily
            else:
                # Fallback to raw data if we have enough raw rows
                if len(df) >= 5:
                    ts_data = df[value_col]
                    # If raw data has duplicate index (same timestamps), we must aggregate or force unique index
                    if ts_data.index.duplicated().any():
                         # Group by timestamp (averaged) to ensure unique index
                         ts_data = ts_data.groupby(level=0).mean()
                else:
                    ts_data = ts_daily # Stick with daily even if small, will fail below
        except Exception:
             ts_data = df[value_col]
        
        # Final Check on Count
        ts_data = ts_data.fillna(method='bfill').fillna(method='ffill')
        if len(ts_data) < 4: 
             raise HTTPException(status_code=400, detail=f"Not enough data points. Found {len(ts_data)}, need at least 4.")

        # 2. Train Model
        # Use simple ExponentialSmoothing which is robust to missingfreq
        try:
            # Auto-detect usage
            seasonality = len(ts_data) > 14 # Only use seasonality if we have enough points (2 weeks+)
            model = ExponentialSmoothing(
                ts_data, 
                seasonal_periods=7 if seasonality else None,
                trend='add' if len(ts_data) > 10 else None, 
                seasonal='add' if seasonality else None, 
                initialization_method="estimated"
            ).fit()
        except Exception as model_err:
             print(f"HW Failed, trying simple: {model_err}")
             # Absolute fallback: Simple Exponential Smoothing
             model = ExponentialSmoothing(ts_data, initialization_method="estimated").fit()
        
        # 3. Forecast
        forecast_values = model.forecast(periods)
        
        # 4. Format Results
        # Historical Data
        history_data = []
        for idx, val in ts_data.items():
            val_clean = None if pd.isna(val) else float(val)
            # Handle index being a date or timestamp
            d_str = str(idx)
            if hasattr(idx, 'date'): d_str = str(idx.date())
            elif ' ' in d_str: d_str = d_str.split(' ')[0] # Trim time if simple date preferred

            history_data.append({
                "date": d_str,
                "actual": val_clean, 
                "predicted": None
            })
        
        # Forecast Data
        # Generate future dates based on frequency or simple daily addition
        last_date = ts_data.index[-1]
        freq = pd.infer_freq(ts_data.index) or 'D'
        future_dates = pd.date_range(start=last_date + pd.Timedelta(days=1), periods=periods, freq=freq)
        
        forecast_data = []
        for date, val in zip(future_dates, forecast_values):
            val_clean = None if pd.isna(val) else float(val)
            forecast_data.append({
                "date": str(date.date()), 
                "actual": None, 
                "predicted": val_clean
            })
        
        return history_data + forecast_data

    except Exception as e:
        print(f"Forecast Error: {e}")
        raise HTTPException(status_code=500, detail=f"Forecasting failed: {str(e)}")

@echo off
setlocal
title Auto-SRE Live Judge Demo

cd /d "C:\Users\sujay\Downloads\tcp_aum"

set PYTHON=c:\Users\sujay\Downloads\tcp_aum\laptop1-codex-validation\.venv-phase1\Scripts\python.exe
set NATS=nats://172.51.154.253:4222
set INCIDENT=order-service_51
set STATE_DB=runtime\judge_demo.db

echo ============================================================
echo           AUTO-SRE LIVE JUDGE DEMONSTRATION
echo ============================================================
echo.
echo Incident : %INCIDENT%
echo Broker   : %NATS%
echo.
echo Publishing real incident into autonomous pipeline...
echo.

"%PYTHON%" scripts\laptop1_incident_publisher.py ^
  --dataset laptop1\frontend_data\unified_master_dataset.json ^
  --incident-id %INCIDENT% ^
  --state-db %STATE_DB% ^
  --nats-url %NATS%

if errorlevel 1 (
    echo.
    echo [ERROR] Incident publication failed.
    pause
    exit /b 1
)

echo.
echo ============================================================
echo INCIDENT PUBLISHED SUCCESSFULLY
echo ============================================================
echo.
echo Laptop 2 should now automatically perform:
echo.
echo   RECEIVE
echo   PHASE 3 DEBATE
echo   RL SHADOW DECISION
echo   PHASE 4 ATTESTATION
echo   SHADOW EXECUTION
echo   VERIFICATION
echo   PHASE34 COMPLETION
echo   PIPELINE COMPLETION
echo.
echo Watch the Laptop 2 supervisor and your event stream.
echo.
pause

endlocal

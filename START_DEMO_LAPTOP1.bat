@echo off
setlocal
title Auto-SRE Laptop 1 Demo Runtime

cd /d "C:\Users\sujay\Downloads\tcp_aum"

echo ============================================================
echo        AUTO-SRE LAPTOP 1 - DEMO STARTUP
echo ============================================================
echo.

echo [1/3] Checking NATS JetStream...

powershell -NoProfile -Command ^
  "$c=Test-NetConnection 172.51.154.253 -Port 4222 -WarningAction SilentlyContinue; if(-not $c.TcpTestSucceeded){exit 1}"

if errorlevel 1 (
    echo.
    echo [ERROR] NATS broker is not reachable on 172.51.154.253:4222
    echo Start the NATS JetStream server first.
    echo.
    pause
    exit /b 1
)

echo [OK] NATS broker reachable.
echo.

echo [2/3] Checking Laptop 1 dataset...

if not exist "laptop1\frontend_data\unified_master_dataset.json" (
    echo [ERROR] unified_master_dataset.json not found.
    pause
    exit /b 1
)

echo [OK] Dataset available.
echo.

echo [3/3] Laptop 1 runtime is ready.

echo.
echo ============================================================
echo        LAPTOP 1 READY FOR JUDGE DEMO
echo ============================================================
echo.
echo NATS       : nats://172.51.154.253:4222
echo Incident   : order-service_51
echo Laptop 2   : expected HOT STANDBY
echo.
echo Next: double-click RUN_JUDGE_DEMO.bat
echo.
pause

endlocal

#!/usr/bin/env bash
# AeroShield AI - Launcher Script
set -e

DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" >/dev/null 2>&1 && pwd )"
cd "$DIR/backend"

echo "=================================================================="
echo "   AeroShield AI — GenAI Smog Navigator & Clean Air Assistant    "
echo "=================================================================="
echo "Starting FastAPI server on http://localhost:8000"
echo "Access the web app in your browser at: http://localhost:8000"
echo "=================================================================="

python3 -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload

#!/bin/bash
ROOT="$(cd "$(dirname "$0")" && pwd)"
echo "Starting FPL Analytics..."

# Kill any existing processes on ports 8001 and 5173
lsof -ti:8001 | xargs kill -9 2>/dev/null
lsof -ti:5173 | xargs kill -9 2>/dev/null

# Start backend
cd "$ROOT/backend"
source .venv/bin/activate
uvicorn main:app --reload --port 8001 &
BACKEND_PID=$!
echo "Backend started on port 8001 (PID: $BACKEND_PID)"

# Start frontend
cd "$ROOT/frontend"
npm run dev &
FRONTEND_PID=$!
echo "Frontend started on port 5173 (PID: $FRONTEND_PID)"

echo ""
echo "FPL Analytics is running!"
echo "Open http://localhost:5173 in your browser"
echo "Press Ctrl+C to stop both servers"

# Wait and cleanup on exit
trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit" INT TERM
wait

#!/bin/bash
echo "Refreshing FPL data..."
cd "$(dirname "$0")/backend"
source .venv/bin/activate
python3 data/fpl_scraper.py --refresh
echo "Re-training model..."
python3 models/train.py
echo "Done! Restart the app to see updated predictions."

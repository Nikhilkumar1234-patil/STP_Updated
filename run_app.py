"""
Application Launch Script for Sewage Treatment Plant (STP) Intelligent Monitoring
Starts Uvicorn server hosting both the FastAPI REST APIs and the built React Dashboard.
"""

import uvicorn
import os
import sys

# Ensure backend directory is in python path
backend_dir = os.path.join(os.path.dirname(__file__), "backend")
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 8000))
    host = os.environ.get("HOST", "127.0.0.1")
    print("=" * 70)
    print("  AI-Based Anomaly Detection & Intelligent Monitoring of STPs")
    print(f"  Serving Unified Dashboard & REST API at: http://{host}:{port}")
    print(f"  API Interactive Documentation: http://{host}:{port}/docs")
    print("=" * 70)
    uvicorn.run("main:app", host=host, port=port, app_dir=backend_dir, reload=False)

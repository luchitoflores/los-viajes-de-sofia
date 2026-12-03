"""API compatible del lector Tiled."""
from pathlib import Path
import runpy
globals().update({k:v for k,v in runpy.run_path(str(Path(__file__).resolve().parents[1]/'frameworks/tiled/tools/tiled_data.py')).items() if not k.startswith('__')})

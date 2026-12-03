"""Entrada compatible del importador del framework Tiled."""
from pathlib import Path
import runpy,sys
folder=Path(__file__).resolve().parents[1]/'frameworks/tiled/tools'
sys.path.insert(0,str(folder))
runpy.run_path(str(folder/'importar-tiled-phaser.py'),run_name='__main__')

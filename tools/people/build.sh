#!/bin/sh
# all people and horses, start to finish. PY points at a Python with numpy, scipy, opencv, pillow and bpy; KAPLAN_EXT/rb holds the Rocketbox files
set -e; cd "$(dirname "$0")"; P="${PY:-python3} -W ignore"
$P rocket_read.py av $(cat rocket_list.txt); $P rocket_read.py all $(cat rocket_clips.txt)
$P rocket_motion.py; $P rocket_horse.py read; $P rocket_horse.py move; $P rocket_make.py

"""Compile local tutorial screencast frames with Pillow (optional dev dependency).
Usage: python scripts/compile_tutorial_gif.py /path/frames.json /path/tutorial.gif
No network access. A shared palette preserves text, white surfaces and teal CTAs.
"""
import json
import sys
from pathlib import Path
from PIL import Image


def main():
    manifest = json.loads(Path(sys.argv[1]).read_text())
    frames = manifest['frames']
    if not frames:
        raise SystemExit('No recording frames')
    output = Path(sys.argv[2])
    output.parent.mkdir(parents=True, exist_ok=True)
    thumbnails = []
    for frame in frames[::max(1, len(frames) // 16)]:
        with Image.open(frame['file']) as source:
            thumb = source.convert('RGB')
            thumb.thumbnail((360, 225))
            thumbnails.append(thumb)
    canvas = Image.new('RGB', (360, 225 * len(thumbnails)))
    for i, thumb in enumerate(thumbnails):
        canvas.paste(thumb, (0, 225 * i))
    palette = canvas.quantize(colors=224, method=Image.Quantize.MEDIANCUT)
    fixed = ['f8fafc', 'ffffff', 'dce9f1', 'e2e8f0', '99f6e4', '5eead4',
             '2dd4bf', 'a1b7c6', '94a3b8', 'cbd5e1', 'e0f2fe', '7dd3fc',
             '020617', '101e30', '0f172a', '111827']
    reserved = [int(color[i:i+2], 16) for color in fixed * 2 for i in (0, 2, 4)]
    palette.putpalette(palette.getpalette()[:224 * 3] + reserved)
    images = []
    for frame in frames:
        with Image.open(frame['file']) as source:
            images.append(source.convert('RGB').resize((1200, 750), Image.Resampling.LANCZOS)
                          .quantize(palette=palette, dither=Image.Dither.NONE))
    durations = [max(40, round(((frames[i+1]['time'] if i+1 < len(frames)
                               else manifest['endTime']) - frame['time']) * 1000))
                 for i, frame in enumerate(frames)]
    images[0].save(output, save_all=True, append_images=images[1:], duration=durations,
                   loop=0, optimize=True, disposal=1)
    images[0].save(output.with_name(output.stem + '-poster.png'))
    print(f'{output.name}: {len(images)} frames, {sum(durations)/1000:.1f}s, '
          f'{output.stat().st_size / 1024**2:.2f} MB')


if __name__ == '__main__':
    main()

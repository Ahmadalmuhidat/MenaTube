import os
import logging
import subprocess

from abc import ABC, abstractmethod

logger = logging.getLogger(__name__)


class TranscoderService(ABC):
  @abstractmethod
  def transcode_video(self, input_file: str, video_id: str, resolution: str, size: str, temp_dir: str = None) -> str:
    """Transcodes a video to a specific resolution/size and returns the local file path."""
    pass

  @abstractmethod
  def transcode_all(self, input_file: str, video_id: str, temp_dir: str = None) -> list[tuple[str, str]]:
    """Transcodes a video to all standard resolutions and returns a list of (resolution, path) tuples."""
    pass


class FFmpegTranscoderService(TranscoderService):
  def __init__(self):
    self.resolutions = {
      "360p": "640x360",
      "480p": "854x480",
      "720p": "1280x720", 
      "1080p": "1920x1080"
    }

  def transcode_video(self, input_file: str, video_id: str, resolution: str, size: str, temp_dir: str = None) -> str:
    output = f"temp_{video_id}_{resolution}.mp4"
    if temp_dir:
      output = os.path.join(temp_dir, output)
      
    command = [
      "ffmpeg",
      "-y",
      "-i", input_file,
      "-vf", f"scale={size}",
      "-c:v", "libx264", "-crf", "23",
      "-preset", "veryfast", "-c:a", "aac",
      "-movflags", "+faststart",
      output
    ]
    
    logger.info(f"Running ffmpeg scale {size} for video {video_id} ({resolution})")
    # Redirect stderr/stdout to DEVNULL or capture to avoid filling system logs with raw ffmpeg progress
    subprocess.run(command, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, check=True)
    logger.info(f"Transcoding complete for resolution {resolution}: {output}")
    return output

  def transcode_all(self, input_file: str, video_id: str, temp_dir: str = None) -> list[tuple[str, str]]:
    files = []
    for res, size in self.resolutions.items():
      try:
        file = self.transcode_video(input_file, video_id, res, size, temp_dir)
        files.append((res, file))
      except subprocess.CalledProcessError as e:
        stderr_output = e.stderr.decode('utf-8', errors='ignore') if e.stderr else 'No stderr'
        logger.error(f"FFmpeg error during transcoding {res} for video {video_id}: {stderr_output}")
      except Exception as e:
        logger.exception(f"Unexpected error during transcoding {res} for video {video_id}: {e}")
    return files

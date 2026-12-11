import logging
import threading
from typing import Optional

import cv2
import numpy as np

logger = logging.getLogger(__name__)


class FaceSwapper:
    """Lazy-loaded InsightFace wrapper. Models download on first use (~500 MB).

    Inference (``swap``) is safe to call from multiple threads — ONNXRuntime
    sessions are thread-safe for ``run`` — so the endpoints can run concurrently
    in FastAPI's threadpool. Only the one-time model load is serialised, so two
    simultaneous first requests cannot both trigger the download.
    """

    def __init__(self) -> None:
        self._analyser = None
        self._swapper = None
        self._load_lock = threading.Lock()

    def _load(self) -> None:
        if self._analyser is not None:
            return
        with self._load_lock:
            if self._analyser is not None:  # another thread loaded while we waited
                return
            self._load_locked()

    def _load_locked(self) -> None:
        try:
            import insightface
            from insightface.app import FaceAnalysis

            self._analyser = FaceAnalysis(
                name="buffalo_l",
                providers=["CUDAExecutionProvider", "CPUExecutionProvider"],
            )
            self._analyser.prepare(ctx_id=0, det_size=(640, 640))

            # Try loading inswapper_128.onnx — may need manual download
            self._swapper = insightface.model_zoo.get_model(
                "inswapper_128",
                download=True,
                download_zip=True,
            )
            if self._swapper is None:
                raise RuntimeError(
                    "inswapper_128.onnx not found. Download it manually:\n"
                    "1. Download from https://github.com/deepinsight/insightface/releases\n"
                    "2. Place at: ~/.insightface/models/inswapper_128/inswapper_128.onnx"
                )
            logger.info("InsightFace models loaded.")
        except Exception as exc:
            raise RuntimeError(f"Failed to load InsightFace models: {exc}") from exc

    def swap(
        self,
        source_img: np.ndarray,
        target_img: np.ndarray,
    ) -> Optional[np.ndarray]:
        """
        Swap the face from source_img into target_img.

        Returns:
          - Swapped result if faces found in both images.
          - target_img copy if no face in target (e.g. back-of-head template).
          - None if no face detected in source (selfie too unclear).
        """
        self._load()

        source_faces = self._analyser.get(source_img)
        if not source_faces:
            return None  # Caller should return 422 — no face in selfie

        target_faces = self._analyser.get(target_img)
        if not target_faces:
            # Back-angle template has no visible face — return template unchanged
            return target_img.copy()

        # Use the largest detected face from the selfie
        source_face = max(source_faces, key=lambda f: (f.bbox[2] - f.bbox[0]) * (f.bbox[3] - f.bbox[1]))

        result = target_img.copy()
        for face in target_faces:
            result = self._swapper.get(result, face, source_face, paste_back=True)

        return result

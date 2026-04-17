from pathlib import PurePosixPath
from uuid import uuid4

import boto3
from botocore.exceptions import BotoCoreError, ClientError
from fastapi import HTTPException, UploadFile, status
from starlette.concurrency import run_in_threadpool

from app.core.config import Settings
from app.schemas import UploadResponse


class UploadService:
    def __init__(self, settings: Settings) -> None:
        self.settings = settings

    async def upload_listing_image(self, file: UploadFile) -> UploadResponse:
        content_type = file.content_type or ""
        if not content_type.startswith("image/"):
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Only image uploads are allowed",
            )
        if not self._is_configured:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="S3 storage is not configured",
            )

        s3_key = self._build_s3_key(file.filename)
        client = self._client()

        try:
            await run_in_threadpool(
                client.upload_fileobj,
                file.file,
                self.settings.s3_bucket_name,
                s3_key,
                ExtraArgs={"ContentType": content_type},
            )
        except (BotoCoreError, ClientError) as exc:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Failed to upload image to S3 storage",
            ) from exc

        return UploadResponse(image_url=self._public_url(s3_key), s3_key=s3_key)

    @property
    def _is_configured(self) -> bool:
        return bool(
            self.settings.s3_endpoint_url
            and self.settings.s3_bucket_name
            and self.settings.s3_access_key_id
            and self.settings.s3_secret_access_key
        )

    def _client(self):
        return boto3.client(
            "s3",
            endpoint_url=self.settings.s3_endpoint_url,
            region_name=self.settings.s3_region,
            aws_access_key_id=self.settings.s3_access_key_id,
            aws_secret_access_key=self.settings.s3_secret_access_key.get_secret_value()
            if self.settings.s3_secret_access_key
            else None,
            verify=self.settings.s3_ca_bundle or True,
        )

    @staticmethod
    def _build_s3_key(filename: str | None) -> str:
        suffix = PurePosixPath(filename or "").suffix.lower()
        if len(suffix) > 12:
            suffix = ""
        return f"listing-images/{uuid4().hex}{suffix}"

    def _public_url(self, s3_key: str) -> str:
        if self.settings.s3_public_base_url:
            return f"{self.settings.s3_public_base_url.rstrip('/')}/{s3_key}"

        endpoint = (self.settings.s3_endpoint_url or "").rstrip("/")
        bucket = self.settings.s3_bucket_name.strip("/")
        return f"{endpoint}/{bucket}/{s3_key}"

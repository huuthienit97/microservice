-- CreateTable
CREATE TABLE "storage_quotas" (
    "id" SERIAL NOT NULL,
    "user_id" VARCHAR(36) NOT NULL,
    "total_quota" BIGINT NOT NULL DEFAULT 10737418240,
    "used_quota" BIGINT NOT NULL DEFAULT 0,
    "warning_sent" BOOLEAN NOT NULL DEFAULT false,
    "last_calculated" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "storage_quotas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "folders" (
    "id" VARCHAR(36) NOT NULL DEFAULT gen_random_uuid(),
    "name" VARCHAR(255) NOT NULL,
    "parent_id" VARCHAR(36),
    "owner_id" VARCHAR(36) NOT NULL,
    "path" TEXT NOT NULL,
    "depth" INTEGER NOT NULL DEFAULT 0,
    "is_root" BOOLEAN NOT NULL DEFAULT false,
    "color" VARCHAR(7) NOT NULL DEFAULT '#3B82F6',
    "description" TEXT,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "deleted_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "folders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "files" (
    "id" VARCHAR(36) NOT NULL DEFAULT gen_random_uuid(),
    "name" VARCHAR(255) NOT NULL,
    "original_name" VARCHAR(255) NOT NULL,
    "slug" VARCHAR(255) NOT NULL,
    "folder_id" VARCHAR(36),
    "owner_id" VARCHAR(36) NOT NULL,
    "file_type" VARCHAR(100) NOT NULL,
    "mime_type" VARCHAR(255) NOT NULL,
    "file_extension" VARCHAR(10) NOT NULL,
    "file_size" BIGINT NOT NULL,
    "storage_provider" VARCHAR(50) NOT NULL DEFAULT 'local',
    "storage_path" TEXT NOT NULL,
    "storage_bucket" VARCHAR(100),
    "thumbnail_path" TEXT,
    "preview_path" TEXT,
    "has_thumbnail" BOOLEAN NOT NULL DEFAULT false,
    "has_preview" BOOLEAN NOT NULL DEFAULT false,
    "preview_generated" BOOLEAN NOT NULL DEFAULT false,
    "thumbnail_sizes" TEXT,
    "preview_metadata" JSONB NOT NULL DEFAULT '{}',
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "checksum" VARCHAR(64) NOT NULL,
    "virus_scan_status" VARCHAR(20) NOT NULL DEFAULT 'pending',
    "virus_scan_date" TIMESTAMP(3),
    "version" INTEGER NOT NULL DEFAULT 1,
    "parent_file_id" VARCHAR(36),
    "status" VARCHAR(20) NOT NULL DEFAULT 'active',
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "deleted_at" TIMESTAMP(3),
    "processing_status" VARCHAR(50) NOT NULL DEFAULT 'completed',
    "upload_ip" TEXT,
    "upload_user_agent" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "files_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "file_shares" (
    "id" VARCHAR(36) NOT NULL DEFAULT gen_random_uuid(),
    "file_id" VARCHAR(36),
    "folder_id" VARCHAR(36),
    "shared_by" VARCHAR(36) NOT NULL,
    "shared_with" VARCHAR(36),
    "share_type" VARCHAR(20) NOT NULL,
    "permission_type" VARCHAR(20) NOT NULL,
    "can_reshare" BOOLEAN NOT NULL DEFAULT false,
    "can_comment" BOOLEAN NOT NULL DEFAULT false,
    "share_token" VARCHAR(100),
    "share_password" VARCHAR(255),
    "share_title" VARCHAR(255),
    "share_description" TEXT,
    "expires_at" TIMESTAMP(3),
    "max_downloads" INTEGER,
    "current_downloads" INTEGER NOT NULL DEFAULT 0,
    "allowed_ips" JSONB,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "deleted_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "file_shares_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "file_access_logs" (
    "id" BIGSERIAL NOT NULL,
    "file_id" VARCHAR(36),
    "share_id" VARCHAR(36),
    "user_id" VARCHAR(36),
    "session_id" VARCHAR(100),
    "action" VARCHAR(50) NOT NULL,
    "access_type" VARCHAR(20) NOT NULL,
    "ip_address" TEXT NOT NULL,
    "user_agent" TEXT,
    "referer" TEXT,
    "country_code" VARCHAR(2),
    "file_name" VARCHAR(255),
    "file_size" BIGINT,
    "response_status" INTEGER,
    "response_time_ms" INTEGER,
    "bytes_transferred" BIGINT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "file_access_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "storage_settings" (
    "id" SERIAL NOT NULL,
    "setting_key" VARCHAR(100) NOT NULL,
    "setting_value" JSONB NOT NULL,
    "description" TEXT,
    "is_public" BOOLEAN NOT NULL DEFAULT false,
    "updated_by" VARCHAR(36),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "storage_settings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "storage_quotas_user_id_key" ON "storage_quotas"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "folders_parent_id_name_owner_id_key" ON "folders"("parent_id", "name", "owner_id");

-- CreateIndex
CREATE UNIQUE INDEX "files_folder_id_name_owner_id_key" ON "files"("folder_id", "name", "owner_id");

-- CreateIndex
CREATE UNIQUE INDEX "file_shares_share_token_key" ON "file_shares"("share_token");

-- CreateIndex
CREATE UNIQUE INDEX "storage_settings_setting_key_key" ON "storage_settings"("setting_key");

-- AddForeignKey
ALTER TABLE "folders" ADD CONSTRAINT "folders_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "folders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "files" ADD CONSTRAINT "files_folder_id_fkey" FOREIGN KEY ("folder_id") REFERENCES "folders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "files" ADD CONSTRAINT "files_parent_file_id_fkey" FOREIGN KEY ("parent_file_id") REFERENCES "files"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "file_shares" ADD CONSTRAINT "file_shares_file_id_fkey" FOREIGN KEY ("file_id") REFERENCES "files"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "file_shares" ADD CONSTRAINT "file_shares_folder_id_fkey" FOREIGN KEY ("folder_id") REFERENCES "folders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "file_access_logs" ADD CONSTRAINT "file_access_logs_file_id_fkey" FOREIGN KEY ("file_id") REFERENCES "files"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "file_access_logs" ADD CONSTRAINT "file_access_logs_share_id_fkey" FOREIGN KEY ("share_id") REFERENCES "file_shares"("id") ON DELETE SET NULL ON UPDATE CASCADE;

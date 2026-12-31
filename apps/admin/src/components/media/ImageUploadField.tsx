import { UploadOutlined } from '@ant-design/icons';
import { Button, ConfigProvider, Image, Space, Upload } from 'antd';
import type { UploadProps } from 'antd';
import { useContext, useState } from 'react';
import {
  useAdminMediaApi,
  type ImageCategory,
} from '../../hooks/useAdminMediaApi';
import { compressImageForUpload } from '../../utils/imageCompression';

interface ImageUploadFieldProps {
  uploadLabel?: string;
  value?: string;
  onChange?: (value: string) => void;
  category: ImageCategory;
  disabled?: boolean;
  onUploadingChange?: (uploading: boolean) => void;
  onUploadError?: (error: unknown) => void;
  validateFile?: (file: File) => Promise<void>;
  compress?: boolean;
}

export function ImageUploadField({ uploadLabel, value, onChange, category, disabled, onUploadingChange, onUploadError, validateFile, compress = true }: ImageUploadFieldProps) {
  const { uploadImage, resolveMediaPath } = useAdminMediaApi();
  const zh = useContext(ConfigProvider.ConfigContext).locale?.locale === 'zh-cn';
  const [uploading, setUploading] = useState(false);

  const uploadProps: UploadProps = {
    disabled: disabled || uploading,
    accept: 'image/*',
    showUploadList: false,
    customRequest: async (options) => {
      try {
        setUploading(true);
        onUploadingChange?.(true);
        const originalFile = options.file as File;
        await validateFile?.(originalFile);
        const optimizedFile = compress ? await compressImageForUpload(originalFile) : originalFile;
        const uploadedPath = await uploadImage(optimizedFile, category);
        onChange?.(uploadedPath);
        options.onSuccess?.({}, new XMLHttpRequest());
      } catch (error) {
        onUploadError?.(error);
        options.onError?.(error as Error);
      } finally {
        setUploading(false);
        onUploadingChange?.(false);
      }
    },
  };

  const previewUrl = value ? resolveMediaPath(value) : '';

  return (
    <Space direction='vertical' size={8} style={{ width: '100%' }}>
      <Upload {...uploadProps}>
        <Button icon={<UploadOutlined />} loading={uploading} disabled={disabled}>
          {uploadLabel ?? (zh ? '上传图片' : 'Upload Image')}
        </Button>
      </Upload>
      {value ? (
        <Image src={previewUrl} alt='uploaded preview' width={180} style={{ borderRadius: 8 }} />
      ) : null}
    </Space>
  );
}

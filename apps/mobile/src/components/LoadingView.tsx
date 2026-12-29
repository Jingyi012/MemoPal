import { MemoLoading } from './ui/MemoLoading';

export default function LoadingView({ description }: { description?: string }) {
  return <MemoLoading fullscreen message={description} />;
}

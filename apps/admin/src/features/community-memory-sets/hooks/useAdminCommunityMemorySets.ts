import { useAdminLanguage } from '../../../i18n/adminLanguage';
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { App } from "antd";
import { adminCommunityMemorySetsApi } from "../../../api/adminCommunityMemorySetsApi";

export const adminCommunityMemorySetsQueryKey = ["admin-community-memory-sets"] as const;

export function useAdminCommunityMemorySets(reload: () => void) {
  const zh = useAdminLanguage().language === 'zh-Hans';
  const queryClient = useQueryClient();
  const { message } = App.useApp();

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: adminCommunityMemorySetsQueryKey });
    reload();
  };

  const hideMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason?: string }) =>
      adminCommunityMemorySetsApi.hide(id, reason),
    onSuccess: async () => {
      message.success((zh ? '记忆集已隐藏。' : 'Memory set hidden from the community library.'));
      await invalidate();
    },
  });

  const restoreMutation = useMutation({
    mutationFn: adminCommunityMemorySetsApi.restore,
    onSuccess: async () => {
      message.success((zh ? '记忆集已恢复。' : 'Memory set restored to the community library.'));
      await invalidate();
    },
  });

  const featuredMutation = useMutation({
    mutationFn: ({ id, featured }: { id: string; featured: boolean }) =>
      adminCommunityMemorySetsApi.setFeatured(id, featured),
    onSuccess: async (_, variables) => {
      message.success(variables.featured ? (zh ? '已推荐记忆集。' : 'Memory set featured in Community.') : (zh ? '已取消推荐。' : 'Memory set removed from featured content.'));
      await invalidate();
    },
  });

  return { hideMutation, restoreMutation, featuredMutation };
}

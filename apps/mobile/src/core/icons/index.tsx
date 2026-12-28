import type { ComponentType } from 'react';
import { useColorScheme } from 'nativewind';
import { memopalThemes } from '@/theme/memopalTheme';
import { appIconSizes } from '@/theme/designSystem';
import * as LucideIcons from './lucide';
import type { LucideIcon as LucideIconComponent, LucideProps } from './lucide';

export type AppIconProps = LucideProps;
export type LucideIcon = ComponentType<LucideProps>;

function createIcon(icon: LucideIconComponent, name: string): LucideIcon {
  const AppIcon: LucideIcon = ({ color, fill, size = appIconSizes.display, strokeWidth, style, testID }) => {
    const { colorScheme } = useColorScheme();
    const theme = memopalThemes[colorScheme ?? 'light'];
    const Icon = icon;

    return (
      <Icon
        color={color ?? theme.ink}
        fill={fill}
        size={size}
        strokeWidth={strokeWidth}
        style={style}
        testID={testID}
      />
    );
  };

  AppIcon.displayName = `AppIcon(${name})`;
  return AppIcon;
}

export const AlertCircle = createIcon(LucideIcons.AlertCircle, 'AlertCircle');
export const Archive = createIcon(LucideIcons.Archive, 'Archive');
export const ArchiveRestore = createIcon(LucideIcons.ArchiveRestore, 'ArchiveRestore');
export const ArrowLeft = createIcon(LucideIcons.ArrowLeft, 'ArrowLeft');
export const ArrowLeftRight = createIcon(LucideIcons.ArrowLeftRight, 'ArrowLeftRight');
export const ArrowRight = createIcon(LucideIcons.ArrowRight, 'ArrowRight');
export const BookOpen = createIcon(LucideIcons.BookOpen, 'BookOpen');
export const BookOpenCheck = createIcon(LucideIcons.BookOpenCheck, 'BookOpenCheck');
export const Bookmark = createIcon(LucideIcons.Bookmark, 'Bookmark');
export const Bell = createIcon(LucideIcons.Bell, 'Bell');
export const Building2 = createIcon(LucideIcons.Building2, 'Building2');
export const CalendarClock = createIcon(LucideIcons.CalendarClock, 'CalendarClock');
export const Camera = createIcon(LucideIcons.Camera, 'Camera');
export const Check = createIcon(LucideIcons.Check, 'Check');
export const CheckCheck = createIcon(LucideIcons.CheckCheck, 'CheckCheck');
export const CheckCircle2 = createIcon(LucideIcons.CheckCircle2, 'CheckCircle2');
export const ChevronDown = createIcon(LucideIcons.ChevronDown, 'ChevronDown');
export const ChevronLeft = createIcon(LucideIcons.ChevronLeft, 'ChevronLeft');
export const ChevronRight = createIcon(LucideIcons.ChevronRight, 'ChevronRight');
export const ChevronUp = createIcon(LucideIcons.ChevronUp, 'ChevronUp');
export const Circle = createIcon(LucideIcons.Circle, 'Circle');
export const CircleHelp = createIcon(LucideIcons.CircleHelp, 'CircleHelp');
export const ClipboardList = createIcon(LucideIcons.ClipboardList, 'ClipboardList');
export const Clock3 = createIcon(LucideIcons.Clock3, 'Clock3');
export const Coins = createIcon(LucideIcons.Coins, 'Coins');
export const Copy = createIcon(LucideIcons.Copy, 'Copy');
export const Crown = createIcon(LucideIcons.Crown, 'Crown');
export const Eye = createIcon(LucideIcons.Eye, 'Eye');
export const Flag = createIcon(LucideIcons.Flag, 'Flag');
export const Flame = createIcon(LucideIcons.Flame, 'Flame');
export const Globe2 = createIcon(LucideIcons.Globe2, 'Globe2');
export const GripVertical = createIcon(LucideIcons.GripVertical, 'GripVertical');
export const Hash = createIcon(LucideIcons.Hash, 'Hash');
export const Heart = createIcon(LucideIcons.Heart, 'Heart');
export const History = createIcon(LucideIcons.History, 'History');
export const Home = createIcon(LucideIcons.Home, 'Home');
export const Image = createIcon(LucideIcons.Image, 'Image');
export const ImagePlus = createIcon(LucideIcons.ImagePlus, 'ImagePlus');
export const Images = createIcon(LucideIcons.Images, 'Images');
export const Inbox = createIcon(LucideIcons.Inbox, 'Inbox');
export const Info = createIcon(LucideIcons.Info, 'Info');
export const LayoutGrid = createIcon(LucideIcons.LayoutGrid, 'LayoutGrid');
export const Layers = createIcon(LucideIcons.Layers, 'Layers');
export const Lightbulb = createIcon(LucideIcons.Lightbulb, 'Lightbulb');
export const Link2 = createIcon(LucideIcons.Link2, 'Link2');
export const List = createIcon(LucideIcons.List, 'List');
export const LogOut = createIcon(LucideIcons.LogOut, 'LogOut');
export const LockKeyhole = createIcon(LucideIcons.LockKeyhole, 'LockKeyhole');
export const Mail = createIcon(LucideIcons.Mail, 'Mail');
export const MoreHorizontal = createIcon(LucideIcons.MoreHorizontal, 'MoreHorizontal');
export const MapPin = createIcon(LucideIcons.MapPin, 'MapPin');
export const Maximize2 = createIcon(LucideIcons.Maximize2, 'Maximize2');
export const MessageCircle = createIcon(LucideIcons.MessageCircle, 'MessageCircle');
export const Pencil = createIcon(LucideIcons.Pencil, 'Pencil');
export const Plus = createIcon(LucideIcons.Plus, 'Plus');
export const RefreshCcw = createIcon(LucideIcons.RefreshCcw, 'RefreshCcw');
export const RefreshCw = createIcon(LucideIcons.RefreshCw, 'RefreshCw');
export const RotateCcw = createIcon(LucideIcons.RotateCcw, 'RotateCcw');
export const ScanText = createIcon(LucideIcons.ScanText, 'ScanText');
export const Search = createIcon(LucideIcons.Search, 'Search');
export const Settings = createIcon(LucideIcons.Settings, 'Settings');
export const Shirt = createIcon(LucideIcons.Shirt, 'Shirt');
export const Share2 = createIcon(LucideIcons.Share2, 'Share2');
export const SlidersHorizontal = createIcon(LucideIcons.SlidersHorizontal, 'SlidersHorizontal');
export const Sparkles = createIcon(LucideIcons.Sparkles, 'Sparkles');
export const Star = createIcon(LucideIcons.Star, 'Star');
export const Trash2 = createIcon(LucideIcons.Trash2, 'Trash2');
export const TrendingUp = createIcon(LucideIcons.TrendingUp, 'TrendingUp');
export const Trophy = createIcon(LucideIcons.Trophy, 'Trophy');
export const Users = createIcon(LucideIcons.Users, 'Users');
export const WalletCards = createIcon(LucideIcons.WalletCards, 'WalletCards');
export const Wifi = createIcon(LucideIcons.Wifi, 'Wifi');
export const WifiOff = createIcon(LucideIcons.WifiOff, 'WifiOff');
export const X = createIcon(LucideIcons.X, 'X');
export const Zap = createIcon(LucideIcons.Zap, 'Zap');

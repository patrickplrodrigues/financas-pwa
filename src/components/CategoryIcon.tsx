import React from 'react';
import {
  Car,
  Droplets,
  Fuel,
  Home,
  Shield,
  ShoppingCart,
  Sparkles,
  Tag,
  Wallet,
  Wifi,
  Zap,
} from 'lucide-react';

const ICON_MAP: Record<string, React.FC<{ className?: string }>> = {
  Home,
  Shield,
  Zap,
  Droplets,
  Wifi,
  Fuel,
  Car,
  ShoppingCart,
  Sparkles,
  Wallet,
  Tag,
};

export const CategoryIcon: React.FC<{ name: string; className?: string }> = ({
  name,
  className = 'w-4 h-4',
}) => {
  const Comp = ICON_MAP[name] || Tag;
  return <Comp className={className} />;
};

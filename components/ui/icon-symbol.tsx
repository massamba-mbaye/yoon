// Icon component using FontAwesome for consistent cross-platform appearance

import { FontAwesome5, FontAwesome } from '@expo/vector-icons';
import { SymbolWeight } from 'expo-symbols';
import { OpaqueColorValue, type StyleProp, type TextStyle } from 'react-native';

/**
 * Mapping complet des SF Symbols vers FontAwesome Icons
 */
const MAPPING = {
  // Navigation de base
  'house.fill': { name: 'home', type: 'FontAwesome5', solid: true },
  'paperplane.fill': { name: 'paper-plane', type: 'FontAwesome5', solid: true },
  'chevron.left.forwardslash.chevron.right': { name: 'code', type: 'FontAwesome5', solid: true },
  'chevron.right': { name: 'chevron-right', type: 'FontAwesome5', solid: true },
  'chevron.left': { name: 'chevron-left', type: 'FontAwesome5', solid: true },
  magnifyingglass: { name: 'search', type: 'FontAwesome5', solid: true },
  'plus.circle.fill': { name: 'plus-circle', type: 'FontAwesome5', solid: true },
  'person.fill': { name: 'user', type: 'FontAwesome5', solid: true },

  // Trajets et localisation
  'car.fill': { name: 'car', type: 'FontAwesome5', solid: true },
  car: { name: 'car', type: 'FontAwesome5' },
  'location.fill': { name: 'map-marker-alt', type: 'FontAwesome5', solid: true },
  calendar: { name: 'calendar-alt', type: 'FontAwesome5' },
  'clock.fill': { name: 'clock', type: 'FontAwesome5', solid: true },
  'chair.fill': { name: 'couch', type: 'FontAwesome5', solid: true },
  'star.fill': { name: 'star', type: 'FontAwesome5', solid: true },
  'arrow.right': { name: 'arrow-right', type: 'FontAwesome5', solid: true },

  // Actions
  'square.and.arrow.up': { name: 'share', type: 'FontAwesome5', solid: true },
  'phone.fill': { name: 'phone', type: 'FontAwesome5', solid: true },
  'message.fill': { name: 'comment', type: 'FontAwesome5', solid: true },
  'bubble.right.fill': { name: 'comment', type: 'FontAwesome5', solid: true },
  'checkmark.circle.fill': { name: 'check-circle', type: 'FontAwesome5', solid: true },
  'xmark.circle.fill': { name: 'times-circle', type: 'FontAwesome5', solid: true },
  'envelope.fill': { name: 'envelope', type: 'FontAwesome5', solid: true },
  'lock.fill': { name: 'lock', type: 'FontAwesome5', solid: true },
  'eye.fill': { name: 'eye', type: 'FontAwesome5', solid: true },
  'eye.slash.fill': { name: 'eye-slash', type: 'FontAwesome5', solid: true },
  'delete.left': { name: 'backspace', type: 'FontAwesome5', solid: true },

  // Info et statut
  'info.circle.fill': { name: 'info-circle', type: 'FontAwesome5', solid: true },
  'exclamationmark.triangle.fill': {
    name: 'exclamation-triangle',
    type: 'FontAwesome5',
    solid: true,
  },
  'exclamationmark.triangle': { name: 'exclamation-triangle', type: 'FontAwesome5' },
  'checkmark.seal.fill': { name: 'certificate', type: 'FontAwesome5', solid: true },

  // Navigation et interface
  'arrow.right.square.fill': { name: 'sign-out-alt', type: 'FontAwesome5', solid: true },
  pencil: { name: 'pencil-alt', type: 'FontAwesome5', solid: true },
  'bell.fill': { name: 'bell', type: 'FontAwesome5', solid: true },
  'shield.fill': { name: 'shield-alt', type: 'FontAwesome5', solid: true },
  'ticket.fill': { name: 'ticket-alt', type: 'FontAwesome5', solid: true },

  // Biométrie et sécurité
  faceid: { name: 'user-circle', type: 'FontAwesome5', solid: true },

  // Thème
  'moon.fill': { name: 'moon', type: 'FontAwesome5', solid: true },
  'sun.max.fill': { name: 'sun', type: 'FontAwesome5', solid: true },
  'gearshape.fill': { name: 'cog', type: 'FontAwesome5', solid: true },
  gear: { name: 'cog', type: 'FontAwesome5', solid: true },

  // Actions supplémentaires
  'xmark.circle': { name: 'times-circle', type: 'FontAwesome5' },
  'checkmark.circle': { name: 'check-circle', type: 'FontAwesome5' },
  'trash.fill': { name: 'trash', type: 'FontAwesome5', solid: true },
  minus: { name: 'minus', type: 'FontAwesome5', solid: true },
  plus: { name: 'plus', type: 'FontAwesome5', solid: true },

  // Crédit et paiement
  'creditcard.fill': { name: 'credit-card', type: 'FontAwesome5', solid: true },
  'minus.circle.fill': { name: 'minus-circle', type: 'FontAwesome5', solid: true },
  'arrow.uturn.left.circle.fill': { name: 'undo', type: 'FontAwesome5', solid: true },
  'circle.fill': { name: 'circle', type: 'FontAwesome5', solid: true },
  clock: { name: 'clock', type: 'FontAwesome5' },
};

type IconSymbolName = keyof typeof MAPPING;

/**
 * An icon component that uses FontAwesome icons for consistent cross-platform appearance.
 * All icons adapt to the theme color provided.
 */
export function IconSymbol({
  name,
  size = 24,
  color,
  style,
}: {
  name: IconSymbolName;
  size?: number;
  color: string | OpaqueColorValue;
  style?: StyleProp<TextStyle>;
  weight?: SymbolWeight;
}) {
  const iconConfig = MAPPING[name];

  if (!iconConfig) {
    console.warn(`Icon "${name}" not found in mapping`);
    return null;
  }

  if (iconConfig.type === 'FontAwesome5') {
    return (
      <FontAwesome5
        name={iconConfig.name as any}
        size={size}
        color={color}
        solid={'solid' in iconConfig ? iconConfig.solid : false}
        style={style}
      />
    );
  }

  return <FontAwesome name={iconConfig.name as any} size={size} color={color} style={style} />;
}

import type { ViewProps } from 'react-native';
import { View, type ViewStyle } from 'react-native';

type MapViewProps = {
  children?: ViewProps['children'];
  style?: ViewStyle;
};

export default function MapView({ children, style }: MapViewProps) {
  return <View style={style}>{children}</View>;
}

export function Marker() {
  return null;
}

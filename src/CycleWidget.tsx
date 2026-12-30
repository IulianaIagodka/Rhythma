import { Text, VStack } from '@expo/ui/swift-ui';
import { font, foregroundStyle, lineLimit, containerBackground, privacySensitive } from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';
import type { WidgetProps } from './widgetData';

function CycleWidget(props: WidgetProps, environment: WidgetEnvironment) {
  'widget';
  const medium = environment.widgetFamily === 'systemMedium';
  return (
    <VStack alignment="leading" spacing={5} modifiers={[containerBackground('#140917', 'widget')]}>
      <Text modifiers={[font({ size: 12, weight: 'semibold' }), foregroundStyle('#FF52EE')]}>{props.heading || 'Rhythma'}</Text>
      {props.enabled ? (
        <VStack alignment="leading" spacing={3} modifiers={[privacySensitive()]}>
          <Text modifiers={[font({ size: medium ? 27 : 21, weight: 'bold' }), foregroundStyle('#FFFFFF'), lineLimit(1)]}>{props.cycle}</Text>
          <Text modifiers={[font({ size: 11 }), foregroundStyle('#D0B9D2'), lineLimit(1)]}>{props.phase}</Text>
          <Text modifiers={[font({ size: 12, weight: 'medium' }), foregroundStyle('#FFFFFF'), lineLimit(1)]}>{props.agenda}</Text>
          {(props.lines || []).slice(0, medium ? 2 : 1).map((line, index) => (
            <Text key={index} modifiers={[font({ size: 11 }), foregroundStyle('#D0B9D2'), lineLimit(1)]}>{line}</Text>
          ))}
        </VStack>
      ) : <Text modifiers={[font({ size: 13 }), foregroundStyle('#D0B9D2')]}>{props.agenda || 'Set up in Rhythma'}</Text>}
    </VStack>
  );
}

export default createWidget('RhythmaCycleWidget', CycleWidget);

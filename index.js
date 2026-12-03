import 'react-native-gesture-handler';
import './src/i18n';
import './src/widget/widgetTaskHandler';
import React, { useEffect } from 'react';
import { View } from 'react-native';
import { registerRootComponent } from 'expo';
import { registerWidgetConfigurationScreen } from 'react-native-android-widget';
import { SnippetWidget } from './src/widget/SnippetWidget';
import { variantFor } from './src/widget/widgetConfig';
import { readWidgetCache } from './src/storage/widgetCache';
import { parseSnippetArray } from './src/utils/validation';
import App from './App';

function WidgetConfigScreen({ widgetInfo, renderWidget, setResult }) {
  useEffect(() => {
    const snippets = parseSnippetArray(readWidgetCache());
    renderWidget(<SnippetWidget snippets={snippets} variant={variantFor(widgetInfo.widgetName)} width={widgetInfo.width} />);
    setResult('ok');
  }, []);
  return <View />;
}

registerWidgetConfigurationScreen(WidgetConfigScreen);

registerRootComponent(App);

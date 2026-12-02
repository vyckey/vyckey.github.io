import './App.css';
import './i18n';
import { useEffect } from 'react';
import { ConfigProvider, theme as antdTheme } from 'antd';
import { RouterProvider } from 'react-router-dom';
import router from './router/Router';
import { useThemeStore } from './store/themeStore';

function ThemedApp() {
  const mode = useThemeStore(state => state.mode);

  useEffect(() => {
    document.documentElement.dataset.theme = mode;
    document.documentElement.style.colorScheme = mode;

    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', mode === 'dark' ? '#10141d' : '#fbfaf6');
  }, [mode]);

  return (
    <ConfigProvider
      theme={{
        algorithm:
          mode === 'dark'
            ? antdTheme.darkAlgorithm
            : antdTheme.defaultAlgorithm,
      }}>
      <div className="App">
        <RouterProvider router={router} />
      </div>
    </ConfigProvider>
  );
}

function App() {
  return <ThemedApp />;
}

export default App;

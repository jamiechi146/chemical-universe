import './styles.css';
import { startRouter } from './router.ts';
import { registerServiceWorker } from './pwa.ts';

startRouter(document.getElementById('app')!);
registerServiceWorker();

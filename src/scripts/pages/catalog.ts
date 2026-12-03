/**
 * The catalog's script (TASARIM.md §9): registers only (DEVIR.md §7.2); each part sets itself up from its own
 * module, inside the page's scope. The method band is the service pages' (service/method.ts).
 */
import { onPage } from '../interlude/lifecycle';
import { initCover } from '../catalog/cover';
import { initSheets } from '../catalog/sheets';
import { initMethod } from '../service/method';

onPage('services', {
  init(main, scope) {
    initCover(main, scope);
    initSheets(main, scope);
    initMethod(main, scope);
  },
});

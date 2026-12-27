import type { TranslationOf } from '..';
import type { app as english } from '../en/app';

/** The Japanese text of src/app: ASL's terms of art and abbreviations stay in English. */
export const app = {
  'app.app.readingServiceRecord': '戦歴を読み込み中…',
  'app.app.readingReport': '戦闘後報告を読み込み中…',
  'app.app.openingCharts': 'チャートを開いています…',
  'app.app.unfoldingAtlas': '地図帳を広げています…',
  'app.main.errorWhat': 'アプリ',
  'app.backendStatus.connectingEmulators': 'ローカルエミュレーターに接続中…',
  'app.backendStatus.connecting': '接続中…',
  'app.backendStatus.emulatorsDown':
    'ローカルエミュレーターを利用できません: {error} — pnpm devで起動してください',
  'app.backendStatus.serverDown': 'サーバーを利用できません: {error}',
  'app.backendStatus.emulatorsUp': 'ローカルエミュレーター · ルールセット {hash}',
  'app.backendStatus.serverUp': 'サーバー稼働中 · ルールセット {hash}',
} satisfies TranslationOf<typeof english>;

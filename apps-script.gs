/**
 * Send Me Viagens — grava os contatos do site numa planilha Google.
 * Opcional: o formulário já funciona só com WhatsApp.
 *
 * 1. Crie uma planilha no Google Sheets.
 * 2. Extensões > Apps Script. Apague o conteúdo e cole este arquivo. Salve.
 * 3. Implantar > Nova implantação > tipo "App da Web".
 *    Executar como: Eu  ·  Quem pode acessar: Qualquer pessoa.
 * 4. Copie a URL gerada (termina em /exec) e cole em APPS_SCRIPT_URL, no topo de assets/js/main.js.
 */
const ABA = 'Contatos';
const COLUNAS = ['data_hora', 'nome', 'whatsapp', 'horario', 'destino', 'destino_outro', 'periodo', 'pessoas', 'criancas', 'motivo',
  'saida', 'investimento', 'pagamento', 'decisao', 'consentimento',
  'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid', 'pagina'];

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sh = ss.getSheetByName(ABA) || ss.insertSheet(ABA);
    if (sh.getLastRow() === 0) sh.appendRow(COLUNAS);
    const p = (e && e.parameter) || {};
    const linha = COLUNAS.map(function (c) {
      if (c === 'data_hora') return Utilities.formatDate(new Date(), 'America/Belem', 'dd/MM/yyyy HH:mm:ss');
      return p[c] || '';
    });
    sh.appendRow(linha);
    return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}

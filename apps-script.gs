/**
 * Send Me Viagens · grava cada formulário do site numa planilha Google.
 *
 * Passo a passo completo no arquivo PLANILHA-PASSO-A-PASSO.txt.
 * Resumo:
 *  1. Crie uma planilha no Google Sheets.
 *  2. Extensões > Apps Script. Apague o conteúdo, cole este arquivo e salve.
 *  3. Rode a função "testar" uma vez e autorize o acesso.
 *  4. Implantar > Nova implantação > App da Web.
 *     Executar como: Eu · Quem pode acessar: Qualquer pessoa.
 *  5. Copie a URL (termina em /exec) e cole em APPS_SCRIPT_URL, no topo de assets/js/main.js.
 */

/* ===================== CONFIGURAÇÃO ===================== */
const PLANILHA_ID = '';                 // ID da planilha (trecho da URL entre /d/ e /edit). Vazio = planilha onde o script foi criado.
const ABA = 'Contatos';                 // nome da aba onde os contatos entram
const FUSO = 'America/Belem';           // fuso horário da data/hora
const EMAIL_AVISO = '';                 // e-mail para receber aviso de cada novo contato. Vazio = sem aviso.

/* Colunas da planilha: [nome do campo no site, título da coluna] */
const COLUNAS = [
  ['data_hora',      'Data e hora'],
  ['status',         'Status'],
  ['nome',           'Nome'],
  ['whatsapp',       'WhatsApp'],
  ['link_whatsapp',  'Abrir conversa'],
  ['horario',        'Melhor horário para ligar'],
  ['destino',        'Destino'],
  ['destino_outro',  'Outro destino (digitado)'],
  ['periodo',        'Quando pretende viajar'],
  ['pessoas',        'Pessoas'],
  ['criancas',       'Crianças'],
  ['motivo',         'Motivo da viagem'],
  ['saida',          'Cidade de saída'],
  ['investimento',   'Investimento'],
  ['pagamento',      'Pagamento'],
  ['decisao',        'Decisão'],
  ['consentimento',  'Consentimento LGPD'],
  ['pagina',         'Página do site'],
  ['utm_source',     'utm_source'],
  ['utm_medium',     'utm_medium'],
  ['utm_campaign',   'utm_campaign'],
  ['utm_content',    'utm_content'],
  ['utm_term',       'utm_term'],
  ['fbclid',         'fbclid']
];
/* ======================================================== */

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const p = (e && e.parameter) || {};
    if (!p.nome && !p.whatsapp) return resposta({ ok: false, erro: 'sem dados' });
    const sh = prepararAba();
    const linha = COLUNAS.map(function (c) { return valor(c[0], p); });
    sh.appendRow(linha);
    avisarPorEmail(p);
    return resposta({ ok: true });
  } catch (err) {
    console.error(err);
    return resposta({ ok: false, erro: String(err) });
  } finally {
    lock.releaseLock();
  }
}

/* Abrir a URL /exec no navegador mostra se o script está publicado */
function doGet() {
  return resposta({ ok: true, mensagem: 'Planilha Send Me conectada. Use o formulário do site para enviar contatos.' });
}

function valor(campo, p) {
  if (campo === 'data_hora') return Utilities.formatDate(new Date(), FUSO, 'dd/MM/yyyy HH:mm:ss');
  if (campo === 'status') return 'Novo';
  if (campo === 'link_whatsapp') {
    const num = String(p.whatsapp || '').replace(/\D/g, '');
    return num ? 'https://wa.me/55' + num : '';
  }
  return limpar(p[campo]);
}

/* Evita que um texto digitado vire fórmula na planilha */
function limpar(v) {
  let s = String(v == null ? '' : v).trim().slice(0, 500);
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}

function planilha() {
  const ss = PLANILHA_ID ? SpreadsheetApp.openById(PLANILHA_ID) : SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) throw new Error('Planilha não encontrada. Preencha PLANILHA_ID no topo do script.');
  return ss;
}

function prepararAba() {
  const ss = planilha();
  const sh = ss.getSheetByName(ABA) || ss.insertSheet(ABA);
  const titulos = COLUNAS.map(function (c) { return c[1]; });
  const atual = sh.getLastRow() ? sh.getRange(1, 1, 1, titulos.length).getValues()[0] : [];
  if (atual.join('|') !== titulos.join('|')) {
    sh.getRange(1, 1, 1, titulos.length).setValues([titulos])
      .setFontWeight('bold').setBackground('#00263B').setFontColor('#FFFFFF');
    sh.setFrozenRows(1);
    const status = SpreadsheetApp.newDataValidation()
      .requireValueInList(['Novo', 'Em contato', 'Proposta enviada', 'Fechou', 'Não fechou'], true).build();
    sh.getRange(2, 2, sh.getMaxRows() - 1, 1).setDataValidation(status);
  }
  return sh;
}

function avisarPorEmail(p) {
  if (!EMAIL_AVISO) return;
  const destino = p.destino === 'Outro destino' && p.destino_outro ? p.destino_outro : (p.destino || '');
  const corpo = [
    'Novo contato pelo site da Send Me.', '',
    'Nome: ' + (p.nome || ''),
    'WhatsApp: ' + (p.whatsapp || ''),
    'Melhor horário: ' + (p.horario || ''),
    'Destino: ' + destino,
    'Quando: ' + (p.periodo || ''),
    'Pessoas: ' + (p.pessoas || '') + (p.criancas === 'Sim' ? ' (com crianças)' : ''),
    'Motivo: ' + (p.motivo || ''),
    'Investimento: ' + (p.investimento || ''),
    'Decisão: ' + (p.decisao || ''), '',
    'Planilha: ' + planilha().getUrl()
  ].join('\n');
  MailApp.sendEmail(EMAIL_AVISO, 'Novo contato no site: ' + (p.nome || '') + ' · ' + destino, corpo);
}

function resposta(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/* Rode esta função uma vez pelo editor: pede a autorização e grava uma linha de teste */
function testar() {
  const r = doPost({ parameter: {
    nome: 'Teste do sistema', whatsapp: '(91) 90000-0000', horario: 'Manhã (8h às 12h)',
    destino: 'Rio de Janeiro', periodo: 'Próximos 30 dias', pessoas: '2 pessoas', criancas: 'Não',
    motivo: 'Comemoração', saida: 'Belém', investimento: 'R$ 5 mil a 10 mil', pagamento: 'Pix à vista',
    decisao: 'Ainda estou comparando', consentimento: 'sim', pagina: '/teste'
  } });
  console.log(r.getContent());
}

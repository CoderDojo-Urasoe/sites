/**
 * 「DNAってなに？ かがくワークショップ」の申込フォームを作成します。
 *
 * 使い方:
 * 1. https://script.google.com/ で新しいプロジェクトを作成する
 * 2. このファイルの内容をコードエディタへ貼り付ける
 * 3. setupDnaWorkshopForm を実行し、Googleアカウントの権限を許可する
 * 4. 実行ログに表示された publishedUrl を申込者へ案内する
 *
 * setupDnaWorkshopForm は再実行しても同じフォームを返します。
 * 新しいフォームを作り直す場合だけ createNewDnaWorkshopForm を実行してください。
 */

const DNA_WORKSHOP_CONFIG = {
  FORM_TITLE: '「DNAってなに？」かがくワークショップ 参加申込',
  EVENT_DATE: '2026年7月26日（日）',
  EVENT_TIME: '14:00〜15:30頃',
  VENUE: 'てだこホール マルチメディア室',
  ELIGIBILITY: '小学2〜4年生（保護者同伴必須）',
  CAPACITY: 6,
  TARGET_FOLDER_ID: '1eABWf_rc28uHjNyExCboxrwVS6iI3VAy',
  TARGET_FOLDER_MANAGER_EMAIL: 'mitsushi@star-crafters.org',
  TARGET_FORM_ID: '1NDiKdal7GdBAGX6uvfTEvMGR183juAKijg5HH93DFC8',
  TARGET_SPREADSHEET_ID: '1l87WHfaXhxVgztEBqXto5gF3PoNbKGvX3rDEsr8S_Vw',
  LEGACY_FORM_ID: '13D60cMqfjTXOs9Y8RyEbagqKSyAZorYQmpe_4xtdxNY',

  // 空欄の場合は、スクリプト実行者のメールアドレスへ新規申込を通知します。
  // 通知先を固定したい場合は 'example@example.com' のように入力してください。
  ADMIN_EMAIL: '',
};

const DNA_WORKSHOP_PROPERTIES = {
  FORM_ID: 'DNA_WORKSHOP_FORM_ID',
  SPREADSHEET_ID: 'DNA_WORKSHOP_SPREADSHEET_ID',
  ADMIN_EMAIL: 'DNA_WORKSHOP_ADMIN_EMAIL',
};

const PARTICIPANT_NAME_QUESTION = '参加するお子さまのお名前';
const SUBMIT_HANDLER = 'onDnaWorkshopFormSubmit';

/**
 * 申込フォーム、回答保存用スプレッドシート、定員管理トリガーを作成します。
 *
 * @return {{formId: string, editUrl: string, publishedUrl: string,
 *   spreadsheetId: string, spreadsheetUrl: string}}
 */
function setupDnaWorkshopForm() {
  const properties = PropertiesService.getScriptProperties();
  const existingFormId = properties.getProperty(
    DNA_WORKSHOP_PROPERTIES.FORM_ID,
  );

  if (existingFormId) {
    tryMoveDnaWorkshopFilesToTargetFolder_();
    const existingResult = getDnaWorkshopFormInfo_();
    console.log(JSON.stringify(existingResult, null, 2));
    return existingResult;
  }

  const config = DNA_WORKSHOP_CONFIG;
  const form = FormApp.create(config.FORM_TITLE, false);

  form
    .setDescription(buildFormDescription_())
    .setCollectEmail(true)
    .setAllowResponseEdits(true)
    .setLimitOneResponsePerUser(false)
    .setProgressBar(true)
    .setPublishingSummary(false)
    .setShowLinkToRespondAgain(false)
    .setConfirmationMessage(
      [
        'お申し込みを受け付けました。',
        '受付状況をメールでお送りしますので、ご確認ください。',
        'ご入力ありがとうございました。',
      ].join('\n'),
    );

  addApplicantQuestions_(form);

  const spreadsheet = SpreadsheetApp.create(
    config.FORM_TITLE + ' 回答一覧',
  );
  form.setDestination(
    FormApp.DestinationType.SPREADSHEET,
    spreadsheet.getId(),
  );
  form.setPublished(true);
  form.setCustomClosedFormMessage(
    '定員に達したため、申し込み受け付けを終了しました。',
  );

  const adminEmail =
    config.ADMIN_EMAIL || Session.getEffectiveUser().getEmail() || '';

  properties.setProperties({
    [DNA_WORKSHOP_PROPERTIES.FORM_ID]: form.getId(),
    [DNA_WORKSHOP_PROPERTIES.SPREADSHEET_ID]: spreadsheet.getId(),
    [DNA_WORKSHOP_PROPERTIES.ADMIN_EMAIL]: adminEmail,
  });

  deleteSubmitTriggers_();
  ScriptApp.newTrigger(SUBMIT_HANDLER)
    .forForm(form)
    .onFormSubmit()
    .create();

  tryMoveDnaWorkshopFilesToTargetFolder_();

  const result = {
    formId: form.getId(),
    editUrl: form.getEditUrl(),
    publishedUrl: form.getPublishedUrl(),
    spreadsheetId: spreadsheet.getId(),
    spreadsheetUrl: spreadsheet.getUrl(),
  };
  console.log(JSON.stringify(result, null, 2));
  return result;
}

/**
 * フォームの質問項目を追加します。
 *
 * @param {GoogleAppsScript.Forms.Form} form
 */
function addApplicantQuestions_(form) {
  form
    .addSectionHeaderItem()
    .setTitle('参加者について')
    .setHelpText('参加するお子さまの情報をご入力ください。');

  form
    .addTextItem()
    .setTitle(PARTICIPANT_NAME_QUESTION)
    .setHelpText('例：浦添 花子')
    .setRequired(true);

  form
    .addTextItem()
    .setTitle('参加するお子さまのお名前（ふりがな）')
    .setHelpText('例：うらそえ はなこ')
    .setRequired(true);

  form
    .addMultipleChoiceItem()
    .setTitle('学年')
    .setChoiceValues(['小学2年生', '小学3年生', '小学4年生'])
    .setRequired(true);

  form
    .addTextItem()
    .setTitle('学校名')
    .setHelpText('例：○○小学校')
    .setRequired(true);

  form
    .addSectionHeaderItem()
    .setTitle('保護者について')
    .setHelpText(
      '当日は保護者の同伴が必要です。連絡の取れる情報をご入力ください。',
    );

  form
    .addTextItem()
    .setTitle('保護者のお名前')
    .setHelpText('例：浦添 太郎')
    .setRequired(true);

  form
    .addTextItem()
    .setTitle('当日に連絡可能な電話番号')
    .setHelpText('ハイフンあり・なしのどちらでも入力できます。')
    .setRequired(true);

  form
    .addMultipleChoiceItem()
    .setTitle('同伴する保護者の人数')
    .setChoiceValues(['1名', '2名', '3名以上'])
    .setRequired(true);

  form
    .addParagraphTextItem()
    .setTitle('アレルギーや当日の配慮事項')
    .setHelpText(
      'イチゴを使った実験を行います。主催者へ伝えておきたいことがあればご入力ください。ない場合は空欄で構いません。',
    )
    .setRequired(false);

  form
    .addParagraphTextItem()
    .setTitle('ご質問・連絡事項')
    .setHelpText('事前に確認したいことがあればご入力ください。')
    .setRequired(false);

  form
    .addCheckboxItem()
    .setTitle('参加条件・個人情報の取り扱いへの同意')
    .setChoiceValues([
      '対象が小学2〜4年生で、当日は保護者が同伴することを確認しました。入力した情報が本イベントの受付・連絡・運営のために使用されることに同意します。',
    ])
    .setRequired(true);
}

/**
 * フォーム送信後に定員を確認し、申込者と管理者へメールを送ります。
 * インストール型フォーム送信トリガーから実行されます。
 *
 * @param {GoogleAppsScript.Events.FormsOnFormSubmit} event
 */
function onDnaWorkshopFormSubmit(event) {
  const properties = PropertiesService.getScriptProperties();
  const formId = properties.getProperty(DNA_WORKSHOP_PROPERTIES.FORM_ID);
  if (!formId) {
    throw new Error('フォームIDが未設定です。setupDnaWorkshopForm を実行してください。');
  }

  const form = FormApp.openById(formId);
  const lock = LockService.getScriptLock();
  let responseCount;
  let accepted;

  lock.waitLock(30000);
  try {
    responseCount = form.getResponses().length;
    accepted = responseCount <= DNA_WORKSHOP_CONFIG.CAPACITY;

    if (responseCount >= DNA_WORKSHOP_CONFIG.CAPACITY) {
      form.setAcceptingResponses(false);
    }
  } finally {
    lock.releaseLock();
  }

  const response = event && event.response ? event.response : null;
  sendApplicantEmail_(response, accepted);
  sendAdminEmail_(response, responseCount, accepted);
}

/**
 * 現在の回答数に応じて、フォームの受付状態を手動で同期します。
 * 回答を削除した後に受付を再開したい場合にも使用できます。
 *
 * @return {{responseCount: number, capacity: number, acceptingResponses: boolean}}
 */
function syncDnaWorkshopCapacity() {
  const form = getDnaWorkshopForm_();
  const responseCount = form.getResponses().length;
  const accepting = responseCount < DNA_WORKSHOP_CONFIG.CAPACITY;

  form.setAcceptingResponses(accepting);

  const result = {
    responseCount: responseCount,
    capacity: DNA_WORKSHOP_CONFIG.CAPACITY,
    acceptingResponses: accepting,
  };
  console.log(JSON.stringify(result, null, 2));
  return result;
}

/**
 * 既存のフォームを残したまま、管理対象を新しいフォームへ切り替えます。
 *
 * @return {{formId: string, editUrl: string, publishedUrl: string,
 *   spreadsheetId: string, spreadsheetUrl: string}}
 */
function createNewDnaWorkshopForm() {
  deleteSubmitTriggers_();
  const properties = PropertiesService.getScriptProperties();
  Object.keys(DNA_WORKSHOP_PROPERTIES).forEach(function (key) {
    properties.deleteProperty(DNA_WORKSHOP_PROPERTIES[key]);
  });
  return setupDnaWorkshopForm();
}

/**
 * 作成済みフォームと回答一覧のURLをログへ表示します。
 *
 * @return {{formId: string, editUrl: string, publishedUrl: string,
 *   spreadsheetId: string, spreadsheetUrl: string}}
 */
function getDnaWorkshopFormInfo() {
  const result = getDnaWorkshopFormInfo_();
  console.log(JSON.stringify(result, null, 2));
  return result;
}

/**
 * 作成済みフォームと回答一覧を指定のGoogle Driveフォルダへ移動します。
 */
function moveDnaWorkshopFilesToTargetFolder() {
  moveDnaWorkshopFilesToTargetFolder_();
  console.log('フォームと回答一覧を指定フォルダへ移動しました。');
}

/**
 * 指定フォルダの管理者へ、フォームと回答一覧の編集権限を付与します。
 */
function shareDnaWorkshopFilesWithTargetManager() {
  const properties = PropertiesService.getScriptProperties();
  const formId = properties.getProperty(DNA_WORKSHOP_PROPERTIES.FORM_ID);
  const spreadsheetId = properties.getProperty(
    DNA_WORKSHOP_PROPERTIES.SPREADSHEET_ID,
  );

  if (!formId || !spreadsheetId) {
    throw new Error('フォームが未作成です。setupDnaWorkshopForm を実行してください。');
  }

  const email = DNA_WORKSHOP_CONFIG.TARGET_FOLDER_MANAGER_EMAIL;
  FormApp.openById(formId).addEditor(email);
  SpreadsheetApp.openById(spreadsheetId).addEditor(email);
  console.log(email + ' にフォームと回答一覧の編集権限を付与しました。');
}

/**
 * 指定フォルダ内に作成したコピーを本番フォームとして有効化します。
 */
function activateTargetFolderCopies() {
  const config = DNA_WORKSHOP_CONFIG;
  const properties = PropertiesService.getScriptProperties();
  const form = FormApp.openById(config.TARGET_FORM_ID);
  const spreadsheet = SpreadsheetApp.openById(
    config.TARGET_SPREADSHEET_ID,
  );

  form.setDestination(
    FormApp.DestinationType.SPREADSHEET,
    spreadsheet.getId(),
  );
  form.setPublished(true);
  form.setCustomClosedFormMessage(
    '定員に達したため、申し込み受け付けを終了しました。',
  );

  properties.setProperties({
    [DNA_WORKSHOP_PROPERTIES.FORM_ID]: form.getId(),
    [DNA_WORKSHOP_PROPERTIES.SPREADSHEET_ID]: spreadsheet.getId(),
  });

  deleteSubmitTriggers_();
  ScriptApp.newTrigger(SUBMIT_HANDLER)
    .forForm(form)
    .onFormSubmit()
    .create();

  const result = getDnaWorkshopFormInfo_();
  console.log(JSON.stringify(result, null, 2));
  return result;
}

/**
 * 移行前フォームを閉じ、本番フォームへ案内します。
 */
function closeLegacyDnaWorkshopForm() {
  const config = DNA_WORKSHOP_CONFIG;
  const legacyForm = FormApp.openById(config.LEGACY_FORM_ID);

  legacyForm
    .setAcceptingResponses(true)
    .setCustomClosedFormMessage(
      '申込フォームを移動しました。案内されている新しい申込URLをご利用ください。',
    )
    .setAcceptingResponses(false);
  console.log('移行前フォームの受付を停止しました。');
}

function buildFormDescription_() {
  const config = DNA_WORKSHOP_CONFIG;
  return [
    'DNAってなに？ 人間もプログラムされてる！？',
    '',
    'イチゴからDNAを抽出する実験、自由研究にそのまま使えるまとめシートの作成、DNA型ストラップ作りを行います。',
    '',
    '【日時】' + config.EVENT_DATE + ' ' + config.EVENT_TIME,
    '【会場】' + config.VENUE,
    '【対象】' + config.ELIGIBILITY,
    '【定員】' + config.CAPACITY + '名（先着順）',
    '【企画・進行】岸ダリア',
    '',
    '※定員に達し次第、受け付けを終了します。',
    '※送信直後の自動メールで受付状況をご確認ください。',
  ].join('\n');
}

function sendApplicantEmail_(response, accepted) {
  if (!response) {
    return;
  }

  const email = response.getRespondentEmail();
  if (!email) {
    return;
  }

  const participantName =
    getResponseValue_(response, PARTICIPANT_NAME_QUESTION) || '参加者';
  const config = DNA_WORKSHOP_CONFIG;
  const statusText = accepted
    ? '定員内で受け付けました。'
    : '定員到達後の送信となったため、参加可否を確認して改めてご連絡します。';

  const body = [
    participantName + ' 様',
    '',
    '「DNAってなに？」かがくワークショップへお申し込みいただき、ありがとうございます。',
    statusText,
    '',
    '【日時】' + config.EVENT_DATE + ' ' + config.EVENT_TIME,
    '【会場】' + config.VENUE,
    '【対象】' + config.ELIGIBILITY,
    '',
    '入力内容を修正する場合は、Googleフォーム送信後に表示された「回答を編集」リンクをご利用ください。',
  ].join('\n');

  try {
    MailApp.sendEmail({
      to: email,
      subject: accepted
        ? '【受付完了】DNAかがくワークショップ'
        : '【受付状況確認中】DNAかがくワークショップ',
      body: body,
      name: 'DNAかがくワークショップ',
    });
  } catch (error) {
    console.error('申込者へのメール送信に失敗しました: ' + error.message);
  }
}

function sendAdminEmail_(response, responseCount, accepted) {
  const properties = PropertiesService.getScriptProperties();
  const adminEmail = properties.getProperty(
    DNA_WORKSHOP_PROPERTIES.ADMIN_EMAIL,
  );
  if (!adminEmail) {
    return;
  }

  const participantName = response
    ? getResponseValue_(response, PARTICIPANT_NAME_QUESTION) || '名前未取得'
    : '回答情報なし';
  const formInfo = getDnaWorkshopFormInfo_();
  const body = [
    '新しい申し込みがありました。',
    '',
    '参加者: ' + participantName,
    '現在の回答数: ' +
      responseCount +
      ' / ' +
      DNA_WORKSHOP_CONFIG.CAPACITY,
    '受付判定: ' + (accepted ? '定員内' : '定員超過・要確認'),
    '',
    '回答一覧:',
    formInfo.spreadsheetUrl,
  ].join('\n');

  try {
    MailApp.sendEmail({
      to: adminEmail,
      subject:
        '【新規申込】DNAワークショップ（' +
        responseCount +
        '/' +
        DNA_WORKSHOP_CONFIG.CAPACITY +
        '）',
      body: body,
      name: 'DNAワークショップ申込管理',
    });
  } catch (error) {
    console.error('管理者へのメール送信に失敗しました: ' + error.message);
  }
}

function getResponseValue_(response, questionTitle) {
  const itemResponses = response.getItemResponses();
  for (let i = 0; i < itemResponses.length; i += 1) {
    if (itemResponses[i].getItem().getTitle() === questionTitle) {
      return String(itemResponses[i].getResponse());
    }
  }
  return '';
}

function getDnaWorkshopForm_() {
  const formId = PropertiesService.getScriptProperties().getProperty(
    DNA_WORKSHOP_PROPERTIES.FORM_ID,
  );
  if (!formId) {
    throw new Error('フォームが未作成です。setupDnaWorkshopForm を実行してください。');
  }
  return FormApp.openById(formId);
}

function getDnaWorkshopFormInfo_() {
  const properties = PropertiesService.getScriptProperties();
  const formId = properties.getProperty(DNA_WORKSHOP_PROPERTIES.FORM_ID);
  const spreadsheetId = properties.getProperty(
    DNA_WORKSHOP_PROPERTIES.SPREADSHEET_ID,
  );

  if (!formId || !spreadsheetId) {
    throw new Error('フォームが未作成です。setupDnaWorkshopForm を実行してください。');
  }

  const form = FormApp.openById(formId);
  const spreadsheet = SpreadsheetApp.openById(spreadsheetId);
  return {
    formId: formId,
    editUrl: form.getEditUrl(),
    publishedUrl: form.getPublishedUrl(),
    spreadsheetId: spreadsheetId,
    spreadsheetUrl: spreadsheet.getUrl(),
  };
}

function moveDnaWorkshopFilesToTargetFolder_() {
  const properties = PropertiesService.getScriptProperties();
  const formId = properties.getProperty(DNA_WORKSHOP_PROPERTIES.FORM_ID);
  const spreadsheetId = properties.getProperty(
    DNA_WORKSHOP_PROPERTIES.SPREADSHEET_ID,
  );

  if (!formId || !spreadsheetId) {
    throw new Error('フォームが未作成です。setupDnaWorkshopForm を実行してください。');
  }

  const folder = DriveApp.getFolderById(
    DNA_WORKSHOP_CONFIG.TARGET_FOLDER_ID,
  );
  DriveApp.getFileById(formId).moveTo(folder);
  DriveApp.getFileById(spreadsheetId).moveTo(folder);
}

function tryMoveDnaWorkshopFilesToTargetFolder_() {
  try {
    moveDnaWorkshopFilesToTargetFolder_();
  } catch (error) {
    console.warn(
      '指定フォルダへ自動移動できませんでした。必要に応じて手動で移動してください: ' +
        error.message,
    );
  }
}

function deleteSubmitTriggers_() {
  const triggers = ScriptApp.getProjectTriggers();
  triggers.forEach(function (trigger) {
    if (trigger.getHandlerFunction() === SUBMIT_HANDLER) {
      ScriptApp.deleteTrigger(trigger);
    }
  });
}

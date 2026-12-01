/**
 * BeNative: sends each response of the "Join the BeNative Community" form to the website, where it becomes a
 * draft in Admin → Drafts. Paste this into the form: ⋮ → Apps Script. It does not run from this project.
 *
 * The secret code is NOT written here (the project is public). It goes in Project Settings → Script properties,
 * as HOST_FORM_SECRET, and the same code in Vercel → Settings → Environment Variables.
 *
 * Run once:  1. checkConnection   2. turnOn
 * Optional:  showResponses, then sendChosen (only the earlier responses you pick)
 *            sendOldResponses (EVERY response from before it was turned on, or any that failed)
 */

// For sendChosen: the numbers that showResponses lists, for example [2] or [1, 4]
var SEND = []

var ADDRESS = 'https://www.benative.in/api/host-form'

function post_(body) {
  var secret = PropertiesService.getScriptProperties().getProperty('HOST_FORM_SECRET')
  if (!secret) throw new Error('Add HOST_FORM_SECRET in Project Settings → Script properties first.')
  var res = UrlFetchApp.fetch(ADDRESS, {
    method: 'post', contentType: 'application/json', payload: JSON.stringify(body),
    headers: { 'x-form-secret': secret.trim() }, muteHttpExceptions: true, followRedirects: false,
  })
  var code = res.getResponseCode()
  if (code !== 200) throw new Error('BeNative answered ' + code + ': ' + res.getContentText().slice(0, 200))
  return JSON.parse(res.getContentText())
}

/** Checks the address and the secret code. Saves nothing. */
function checkConnection() {
  if (post_({ check: true }).connected) Logger.log('Connected to BeNative. Now run turnOn.')
}

/** Sends every new response from now on. Running it again does no harm. */
function turnOn() {
  var form = FormApp.getActiveForm()
  var already = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'onHostFormSubmit' })
  if (!already) ScriptApp.newTrigger('onHostFormSubmit').forForm(form).onFormSubmit().create()
  Logger.log('On: new responses now become drafts in BeNative.')
}

function turnOff() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'onHostFormSubmit') ScriptApp.deleteTrigger(t)
  })
  Logger.log('Off: new responses are no longer sent.')
}

/** Runs by itself on each response. If sending fails, Google emails you and sendOldResponses tries again. */
function onHostFormSubmit(e) {
  send_(e.response)
}

/** Lists every response with its number. Sends nothing. */
function showResponses() {
  var props = PropertiesService.getScriptProperties(), list = FormApp.getActiveForm().getResponses()
  list.forEach(function (r, i) {
    Logger.log(label_(r, i + 1) + (props.getProperty('sent_' + r.getId()) ? ' (already sent)' : ' (not sent)'))
  })
  Logger.log('Responses: ' + list.length + '. Put the numbers you want in SEND at the top, save, then run sendChosen.')
}

/** Sends only the responses numbered in SEND. If one of the numbers is wrong, nothing is sent. */
function sendChosen() {
  var list = FormApp.getActiveForm().getResponses(), chosen = [].concat(SEND)
  if (!chosen.length) throw new Error('SEND is empty. Run showResponses, put the numbers in SEND at the top, and save.')
  var wrong = chosen.filter(function (n) { return !list[n - 1] })
  if (wrong.length) throw new Error('Nothing sent. Not in the list: ' + wrong.join(', ') + '. Run showResponses again.')
  chosen.forEach(function (n) {
    var r = list[n - 1], label = label_(r, n)
    try { Logger.log(label + (send_(r) ? ': sent, see Admin → Drafts' : ': already sent before, not sent again')) }
    catch (err) { Logger.log(label + ': FAILED. ' + err.message) }
  })
}

// "2. 14 May 2026: homestay name, village"
function label_(response, n) {
  function answerTo(start) {
    var found = response.getItemResponses().filter(function (item) { return start.test(item.getItem().getTitle().trim()) })[0]
    return found ? String(found.getResponse() || '').replace(/\s+/g, ' ').trim().slice(0, 60) : ''
  }
  var date = Utilities.formatDate(response.getTimestamp(), Session.getScriptTimeZone(), 'd MMM yyyy')
  var village = answerTo(/^village/i)
  return n + '. ' + date + ': ' + (answerTo(/^homestay name/i) || '(no homestay name)') + (village ? ', ' + village : '')
}

/** Sends the responses that have not been sent yet, oldest first. */
function sendOldResponses() {
  var sent = 0, failed = 0
  FormApp.getActiveForm().getResponses().forEach(function (r) {
    try { if (send_(r)) sent++ } catch (err) { failed++; Logger.log(r.getTimestamp() + ': ' + err.message) }
  })
  Logger.log(sent + ' sent, ' + failed + ' failed.')
}

/** Each response is sent once: a draft you discarded or published is not made again. */
function send_(response) {
  var done = PropertiesService.getScriptProperties()
  var key = 'sent_' + response.getId()
  if (done.getProperty(key)) return false
  post_({
    responseId: response.getId(),
    submittedAt: response.getTimestamp().toISOString(),
    answers: response.getItemResponses().map(function (item) {
      var a = item.getResponse()
      return { question: item.getItem().getTitle(), answer: Array.isArray(a) ? [].concat.apply([], a).filter(Boolean).map(String) : String(a == null ? '' : a) }
    }),
  })
  done.setProperty(key, '1')
  return true
}

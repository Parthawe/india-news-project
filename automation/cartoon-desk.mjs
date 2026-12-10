const presets = [
  {id:'paper', en:'Paper', hi:'कागज़'},
  {id:'dust', en:'Oxide wash', hi:'लाल मिट्टी'},
  {id:'dusk', en:'Dusk', hi:'साँझ'},
];

export function cartoonDeskLinks(lang, base='') {
  const hi=lang==='hi', path=`${base}/${lang}/cartoons`;
  return `<nav class="cartoon-desk-links" aria-label="${hi?'कार्टून डेस्क':'Cartoon desk'}">
  <a href="${path}/">${hi?'रोज़ का कार्टून':'Daily Cartoon'}</a>
  <a href="${path}/concerns/">${hi?'अपनी चिंता लिखें':'Voice a concern'}</a>
  <a href="${path}/design/">${hi?'चित्र शैली':'Design system'}</a></nav>`;
}

export function renderCartoonDesign(lang, base='') {
  const hi=lang==='hi', t=(en,hindi)=>hi?hindi:en;
  const options=presets.map(({id,en,hi:hindi})=>`<option value="${id}">${t(en,hindi)}</option>`).join('');
  return `<section class="cartoon-desk cartoon-system" data-cartoon-system>
  <header class="page-head"><h1>${t('The cartoon design system','कार्टून की चित्र शैली')}</h1>
  <p class="lead">${t('Meera’s ink, paper and type in a set of reusable settings.','मीरा की स्याही, कागज़ और अक्षरों के लिए दोबारा इस्तेमाल की जा सकने वाली शैली।')}</p>
  ${cartoonDeskLinks(lang,base)}</header>
  <section aria-labelledby="cartoon-material-title">
    <h2 id="cartoon-material-title">${t('Paper and grain','कागज़ और बनावट')}</h2>
    <fieldset data-cartoon-controls disabled>
      <label for="cartoon-material">${t('Gradient','रंगों का मेल')}</label>
      <select id="cartoon-material" data-cartoon-material>${options}</select>
      <label for="cartoon-grain">${t('Grain','दानेदार बनावट')}</label>
      <select id="cartoon-grain" data-cartoon-grain>
        <option value="off">${t('Off','बंद')}</option>
        <option value="fine" selected>${t('Fine','बारीक')}</option>
        <option value="strong">${t('Strong','गहरी')}</option>
      </select>
    </fieldset>
    <div class="cartoon-material" data-cartoon-preview data-paper="paper" data-grain="fine">
      <span>${t('Meera · Editorial cartoon','मीरा · संपादकीय कार्टून')}</span>
    </div>
    <p>${t('The gradient and grain frame the drawing. Captions stay on a plain reading surface.','रंग और बनावट चित्र के चारों ओर हैं। संवाद सादे हिस्से पर रहता है।')}</p>
    <div class="cartoon-palette">${[['Ink','#1D2529','स्याही'],['Paper','#F7F4EE','कागज़'],['Oxide','#A23B2A','लाल मिट्टी']].map(([name,colour,hindi])=>`<div><span style="background:${colour}" aria-hidden="true"></span><strong>${t(name,hindi)}</strong><code>${colour}</code></div>`).join('')}</div>
  </section>
  <section aria-labelledby="cartoon-character-title">
    <h2 id="cartoon-character-title">${t('Meera','मीरा')}</h2>
    <figure class="cartoon-character"><img src="${base}/images/cartoons/meera-reference.webp" width="1200" height="800" loading="lazy" decoding="async" alt="${t('Meera’s reference sheet with three expressions and standing, speaking and listening poses.','मीरा के तीन भाव और खड़े होने, बोलने व सुनने की मुद्राएँ।')}">
    <figcaption>${t('Round glasses, a black bob and an oxide pencil. Keep these cues consistent across stories.','गोल चश्मा, छोटे काले बाल और लाल पेंसिल। हर कहानी में ये पहचान बनी रहे।')}</figcaption></figure>
    <p>${t('Use Source Serif 4 and Noto Serif Devanagari for the dialogue. Use the interface sans for labels, dates and sources.','संवाद के लिए Source Serif 4 और Noto Serif Devanagari रखें। लेबल, तारीख और स्रोतों के लिए सैंस अक्षर रखें।')}</p>
  </section>
</section>`;
}

export function renderConcernDesk(lang, base='') {
  const hi=lang==='hi', t=(en,hindi)=>hi?hindi:en;
  return `<section class="cartoon-desk concern-desk" data-concern-desk>
  <header class="page-head"><h1>${t('Voice a concern','अपनी चिंता लिखें')}</h1>
  <p class="lead">${t('What should we pay closer attention to? Put the issue, its impact and the evidence in one place.','किस मुद्दे पर हमें और ध्यान देना चाहिए? समस्या, उसका असर और सबूत एक जगह लिखें।')}</p>
  ${cartoonDeskLinks(lang,base)}</header>
  <form method="dialog" data-concern-form>
    <p id="concern-privacy">${t('This is a private draft. Copy or download it when you are ready to share it. Leave out names, contact details and anything that could identify someone at risk.','यह निजी मसौदा है। साझा करने के लिए इसे कॉपी या डाउनलोड करें। नाम, संपर्क और किसी जोखिम में पड़े व्यक्ति की पहचान बताने वाली जानकारी छोड़ दें।')}</p>
    <fieldset data-concern-fields disabled aria-describedby="concern-privacy">
      <label for="concern-issue">${t('What happened?', 'क्या हुआ?')}</label>
      <textarea id="concern-issue" name="issue" rows="4" required maxlength="1200"></textarea>
      <label for="concern-impact">${t('Who is affected, and how?', 'किस पर और कैसे असर पड़ा?')}</label>
      <textarea id="concern-impact" name="impact" rows="3" required maxlength="800"></textarea>
      <label for="concern-evidence">${t('Public evidence link (optional)', 'सार्वजनिक सबूत का लिंक (वैकल्पिक)')}</label>
      <input id="concern-evidence" name="evidence" type="url" maxlength="600">
      <label for="concern-question">${t('What should be checked next? (optional)', 'आगे क्या जाँचना चाहिए? (वैकल्पिक)')}</label>
      <textarea id="concern-question" name="question" rows="2" maxlength="500"></textarea>
      <div class="concern-actions">
        <button type="submit" class="button">${t('Prepare brief','संक्षेप तैयार करें')}</button>
      </div>
    </fieldset>
    <noscript><p>${t('Preparing a brief in this browser requires JavaScript. The questions above can also guide your own written note.','इसी ब्राउज़र में संक्षेप तैयार करने के लिए जावास्क्रिप्ट चाहिए। ऊपर के सवालों से आप अपना नोट भी लिख सकते हैं।')}</p></noscript>
  </form>
  <div data-concern-result hidden>
    <label for="concern-brief">${t('Your concern brief', 'आपकी चिंता का संक्षेप')}</label>
    <textarea id="concern-brief" data-concern-brief rows="10" readonly></textarea>
    <div class="concern-actions">
      <button type="button" class="button" data-concern-copy>${t('Copy brief', 'कॉपी करें')}</button>
      <button type="button" class="button secondary" data-concern-download>${t('Download text', 'टेक्स्ट डाउनलोड करें')}</button>
    </div>
  </div>
  <p role="status" data-concern-status></p>
</section>`;
}

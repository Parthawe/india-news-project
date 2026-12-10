const presets = [
  {id:'paper', en:'Paper', hi:'कागज़'},
  {id:'dust', en:'Oxide wash', hi:'लाल मिट्टी'},
  {id:'dusk', en:'Dusk', hi:'साँझ'},
];

const coverGradients = [
  {id:'ember-tide', en:'Ember Tide', hi:'अंगार और लहर', use:['Lead stories and issue covers','मुख्य खबरें और अंक के कवर']},
  {id:'monsoon', en:'Monsoon', hi:'मानसून', use:['Civic stories and reader questions','शहर की खबरें और पाठकों के सवाल']},
  {id:'indigo-bloom', en:'Indigo Bloom', hi:'नील की छटा', use:['Cartoon teasers and culture','कार्टून की झलक और संस्कृति']},
  {id:'evening-gold', en:'Evening Gold', hi:'सुनहरी शाम', use:['Explainers and timelines','व्याख्याएँ और घटनाक्रम']},
];

export function cartoonDeskLinks(lang, base='') {
  const hi=lang==='hi', path=`${base}/${lang}/cartoons`;
  return `<nav class="cartoon-desk-links" aria-label="${hi?'कार्टून डेस्क':'Cartoon desk'}">
  <a href="${path}/">${hi?'रोज़ का कार्टून':'Daily Cartoon'}</a>
  <a href="${path}/chintu/">${hi?'चिंटू की नज़र से':'Chintu’s Take'}</a>
  <a href="${path}/concerns/">${hi?'अपनी चिंता लिखें':'Voice a concern'}</a>
  <a href="${path}/design/">${hi?'चित्र शैली':'Design system'}</a></nav>`;
}

export function renderCartoonDesign(lang, base='') {
  const hi=lang==='hi', t=(en,hindi)=>hi?hindi:en;
  const options=presets.map(({id,en,hi:hindi})=>`<option value="${id}">${t(en,hindi)}</option>`).join('');
  return `<section class="cartoon-desk cartoon-system" data-cartoon-system>
  <header class="page-head"><h1>${t('The cartoon design system','कार्टून की चित्र शैली')}</h1>
  <p class="lead">${t('Paper, ink and type for the oneIndian.news cartoon desk.','oneIndian.news के कार्टूनों के लिए कागज़, स्याही और अक्षर।')}</p>
  ${cartoonDeskLinks(lang,base)}</header>
  <section id="cover-gradients" aria-labelledby="cover-gradient-title">
    <h2 id="cover-gradient-title">${t('Cover gradients','कवर के रंग')}</h2>
    <p>${t('Grainy, 4:5 backgrounds for covers and social cards. Each 1080 × 1350 download is ready for your own headline.','कवर और सोशल कार्ड के लिए दानेदार 4:5 पृष्ठभूमि। हर 1080 × 1350 फ़ाइल पर अपना शीर्षक लगाएँ।')}</p>
    <ul class="cover-gradient-grid">
      ${coverGradients.map(({id,en,hi:hindi,use})=>`<li>
        <div class="cover-gradient" data-cover="${id}"><span>${t(en,hindi)}</span></div>
        <div class="cover-gradient-actions">
          <p>${t(...use)}</p>
          <a href="${base}/images/gradients/${id}.webp" download aria-label="${t('Download','डाउनलोड करें')} ${t(en,hindi)} (WebP)">${t('Download WebP','WebP डाउनलोड करें')}</a>
        </div>
      </li>`).join('')}
    </ul>
  </section>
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
      <span>${t('Editorial cartoon','संपादकीय कार्टून')}</span>
    </div>
    <p>${t('The gradient and grain frame the drawing. Captions stay on a plain reading surface.','रंग और बनावट चित्र के चारों ओर हैं। संवाद सादे हिस्से पर रहता है।')}</p>
    <div class="cartoon-palette">${[['Ink','#1D2529','स्याही'],['Paper','#F7F4EE','कागज़'],['Oxide','#A23B2A','लाल मिट्टी']].map(([name,colour,hindi])=>`<div><span style="background:${colour}" aria-hidden="true"></span><strong>${t(name,hindi)}</strong><code>${colour}</code></div>`).join('')}</div>
  </section>
  <section aria-labelledby="cartoon-character-title">
    <h2 id="cartoon-character-title">${t('Meera','मीरा')}</h2>
    <figure class="cartoon-character"><img src="${base}/images/cartoons/meera-reference.webp" width="1200" height="800" loading="lazy" decoding="async" alt="${t('Meera’s reference sheet with three expressions and standing, speaking and listening poses.','मीरा के तीन भाव और खड़े होने, बोलने व सुनने की मुद्राएँ।')}">
    <figcaption>${t('Round glasses, a black bob and an oxide pencil. Keep these cues consistent across stories.','गोल चश्मा, छोटे काले बाल और लाल पेंसिल। हर कहानी में ये पहचान बनी रहे।')}</figcaption></figure>
    <a class="cartoon-feature-link" href="${base}/images/cartoons/meera-reference.webp" download>${t('Download Meera’s reference sheet','मीरा की चित्र-संदर्शिका डाउनलोड करें')}</a>
    <p>${t('Use Source Serif 4 and Noto Serif Devanagari for the dialogue. Use the interface sans for labels, dates and sources.','संवाद के लिए Source Serif 4 और Noto Serif Devanagari रखें। लेबल, तारीख और स्रोतों के लिए सैंस अक्षर रखें।')}</p>
  </section>
  <section aria-labelledby="chintu-character-title">
    <h2 id="chintu-character-title">${t('Chintu','चिंटू')}</h2>
    <figure class="cartoon-character"><img src="${base}/images/cartoons/chintu-reference.webp" width="1200" height="800" loading="lazy" decoding="async" alt="${t('Chintu’s reference sheet shows three expressions and standing, speaking and listening poses.','चिंटू के तीन भाव और खड़े होने, बोलने व सुनने की मुद्राएँ।')}">
    <figcaption>${t('A sweep of black hair, an indigo overshirt and a faded red crossbody bag.','माथे पर काले बालों की लट, नीली कमीज़ और कंधे से लटका फीका लाल झोला।')}</figcaption></figure>
    <a class="cartoon-feature-link" href="${base}/images/cartoons/chintu-reference.webp" download>${t('Download Chintu’s reference sheet','चिंटू की चित्र-संदर्शिका डाउनलोड करें')}</a>
    <p><a href="${base}/${lang}/cartoons/chintu/">${t('Read Chintu’s Take','चिंटू की नज़र से पढ़ें')}</a></p>
  </section>
</section>`;
}

export function renderChintu(lang, base='') {
  const hi=lang==='hi', t=(en,hindi)=>hi?hindi:en;
  return `<article class="cartoon-desk chintu-column" data-chintu-column>
  <header class="page-head">
    <p class="editorial-kicker">${t('Chintu’s Take · Fictional pilot','चिंटू की नज़र से · काल्पनिक पहला अंक')}</p>
    <h1>${t('The long way round','इतना लंबा चक्कर')}</h1>
    <p class="lead">${t('A short walk to the bus stop gets complicated.','बस स्टॉप तक का छोटा-सा रास्ता आज कुछ लंबा हो गया।')}</p>
    ${cartoonDeskLinks(lang,base)}
  </header>
  <figure class="cartoon-art">
    <div class="cartoon-material" data-paper="paper" data-grain="fine">
      <img src="${base}/images/cartoons/chintu-the-long-way-round.webp" width="1200" height="800" decoding="async" alt="${t('Chintu stops where barricades block the pavement. A yellow route loops through the street before returning to the pavement.','फुटपाथ पर बैरिकेड के सामने चिंटू रुका है। पीली लकीर सड़क का लंबा चक्कर काटकर फिर फुटपाथ पर लौटती है।')}">
    </div>
    <figcaption>“${t('Does the footpath also have a connecting bus?','इस फुटपाथ के लिए भी बस बदलनी पड़ेगी क्या?')}”</figcaption>
  </figure>
  <div class="section prose">
    <p>${t('I left five minutes early for the bus. The footpath was right where I’d left it yesterday. So was the bus stop. Only the bit between them had changed.', 'आज बस के लिए पाँच मिनट पहले निकला। फुटपाथ वहीं था जहाँ कल था। बस स्टॉप भी वहीं था। बस बीच का रास्ता बदल गया था।')}</p>
    <p>${t('I could see the pavement start again on the other side of the barricades. I could also see the road I was apparently meant to walk down to get there. I wondered who tried the detour on foot before deciding it was ready.', 'बैरिकेड के उस पार फुटपाथ फिर शुरू होता दिख रहा था। वहाँ तक पहुँचने के लिए जिस सड़क पर पैदल जाना था, वह भी दिख रही थी। सोचा, रास्ता खोलने से पहले किसी ने इस चक्कर को पैदल चलकर देखा भी होगा?')}</p>
  </div>
  <footer>
    <p class="cartoon-credit">${t('Chintu is a fictional 24-year-old commuter. This illustrated column is editorial satire.', 'चिंटू 24 साल का एक काल्पनिक मुसाफ़िर है। यह चित्रित कॉलम संपादकीय व्यंग्य है।')}</p>
    <div class="cartoon-desk-links">
      <a href="${base}/${lang}/cartoons/concerns/">${t('Write about a concern you’ve noticed','अपने आस-पास की किसी समस्या के बारे में लिखें')}</a>
      <a href="${base}/${lang}/cartoons/design/#chintu-character-title">${t('Chintu’s character reference','चिंटू की चित्र-संदर्शिका')}</a>
    </div>
  </footer>
</article>`;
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

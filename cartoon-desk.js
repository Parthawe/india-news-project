(() => {
  const hi = document.documentElement.lang === 'hi';
  const t = (en, hindi) => hi ? hindi : en;

  const mounted = new WeakSet();
  function mount() {
    const system = document.querySelector('[data-cartoon-system]');
    if (system && !mounted.has(system)) {
      mounted.add(system);
      const controls = system.querySelector('[data-cartoon-controls]');
      const preview = system.querySelector('[data-cartoon-preview]');
      controls.disabled = false;
      controls.addEventListener('change', () => {
        preview.dataset.paper = controls.querySelector('[data-cartoon-material]').value;
        preview.dataset.grain = controls.querySelector('[data-cartoon-grain]').value;
      });
    }

    const desk = document.querySelector('[data-concern-desk]');
    if (!desk || mounted.has(desk)) return;
    mounted.add(desk);
    const form = desk.querySelector('[data-concern-form]');
    const fields = form.querySelector('[data-concern-fields]');
    const result = desk.querySelector('[data-concern-result]');
    const brief = desk.querySelector('[data-concern-brief]');
    const status = desk.querySelector('[data-concern-status]');
    fields.disabled = false;
    form.addEventListener('input', () => {
      result.hidden = true;
      brief.value = '';
      status.textContent = '';
    });
    form.addEventListener('submit', event => {
      event.preventDefault();
      const values = new FormData(form);
      const issue = values.get('issue').trim();
      const impact = values.get('impact').trim();
      const evidence = values.get('evidence').trim();
      const question = values.get('question').trim();
      if (!issue || !impact) {
        status.textContent = t('Describe what happened and who it affects.', 'बताएँ क्या हुआ और किस पर असर पड़ा।');
        return;
      }
      if (evidence && !/^https?:\/\//i.test(evidence)) {
        status.textContent = t('Use a public link beginning with https:// or http://.', 'https:// या http:// से शुरू होने वाला सार्वजनिक लिंक दें।');
        return;
      }
      brief.value = [
        t('Concern brief', 'चिंता का संक्षेप'),
        `${t('What happened', 'क्या हुआ')}\n${issue}`,
        `${t('Who is affected', 'किस पर असर पड़ा')}\n${impact}`,
        evidence && `${t('Public evidence', 'सार्वजनिक सबूत')}\n${evidence}`,
        question && `${t('What to check next', 'आगे क्या जाँचें')}\n${question}`,
      ].filter(Boolean).join('\n\n');
      result.hidden = false;
      brief.focus();
      status.textContent = t('Your brief is ready to copy or download.', 'आपका संक्षेप कॉपी या डाउनलोड करने के लिए तैयार है।');
    });

    desk.querySelector('[data-concern-copy]').addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(brief.value);
        status.textContent = t('Brief copied.', 'संक्षेप कॉपी हो गया।');
      } catch {
        brief.focus();
        brief.select();
        status.textContent = t('Select and copy the text from the brief.', 'संक्षेप से टेक्स्ट चुनकर कॉपी करें।');
      }
    });
    desk.querySelector('[data-concern-download]').addEventListener('click', () => {
      const url = URL.createObjectURL(new Blob([brief.value+'\n'], {type:'text/plain;charset=utf-8'}));
      const link = document.createElement('a');
      link.href = url;
      link.download = 'unfiltered-india-concern.txt';
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
  }
  mount();
  new MutationObserver(mount).observe(document.body,{childList:true,subtree:true});
})();

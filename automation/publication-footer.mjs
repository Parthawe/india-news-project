export function renderPublicationFooter(lang, base='') {
  const hi=lang==='hi';
  const t=(en,hindi)=>hi?hindi:en;
  const edition=`${base}/${hi?'hi':'en'}/`;
  const groups=[
    [t('Publication','प्रकाशन'), [
      ['archive',t('Edition archive','अंकों का संग्रह')],
      ['magazine',t('Monthly magazine','मासिक पत्रिका')],
      ['cartoons',t('Cartoon desk','कार्टून डेस्क')],
      ['brand',t('Our identity','हमारी पहचान')],
      ['illustrations',t('Illustrations','चित्र संग्रह')],
    ]],
    [t('Reader help','पाठक सहायता'), [
      ['method',t('How we report','हम कैसे रिपोर्ट करते हैं')],
      ['sources',t('Source profiles','स्रोत परिचय')],
      ['corrections',t('Corrections','सुधार')],
      ['cartoons/concerns',t('Voice a concern','अपनी चिंता लिखें')],
      ['design-system',t('Design system','डिज़ाइन प्रणाली')],
    ]],
    [t('Tools','उपकरण'), [
      ['latest',t('Search reporting','रिपोर्टिंग खोजें')],
      ['comparisons',t('Compare coverage','कवरेज की तुलना')],
      ['coverage-gaps',t('Uneven coverage','कवरेज में अंतर')],
      ['coverage-desk',t('Coverage desk','कवरेज डेस्क')],
      ['chat',t('Ask Unfiltered India News','Unfiltered India News से पूछें')],
    ]],
    [t('Policies & preferences','नीतियाँ और प्राथमिकताएँ'), [
      ['privacy',t('Privacy','गोपनीयता')],
      ['terms',t('Terms','शर्तें')],
      ['preferences',t('Email preferences & unsubscribe','ईमेल प्राथमिकताएँ और सदस्यता समाप्ति')],
    ]],
  ];
  return `<footer class="footer publication-footer">
  <nav aria-label="${t('Footer','पादलेख')}" data-footer-directory>
  ${groups.map(([title,links])=>`<section><h2>${title}</h2><ul>${links.map(([path,label])=>`<li><a href="${edition}${path}/">${label}</a></li>`).join('')}</ul></section>`).join('')}
  </nav>
  <div class="publication-footer-bottom">
    <a href="${edition}languages/" data-language-picker>${t('Edition language','संस्करण की भाषा')}</a>
    <p class="translation-disclosure">${t('Google-translated views are machine translations. Check names, numbers and claims against the original.','Google से अनूदित पाठ मशीन अनुवाद हैं। नाम, आँकड़े और दावे मूल पाठ से जाँचें।')}</p>
  </div>
  <a class="publication-footer-wordmark notranslate" translate="no" href="${edition}" aria-label="Unfiltered India News">Unfiltered India<span> News</span></a>
</footer>`;
}

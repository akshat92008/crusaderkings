export function capitalAccounts(h,esc,open=false){
 if(!h?.accounts?.length)return '';
 return '<details '+(open?'open ':'')+'class="fiscal-book ht-advanced" data-capital-section="accounts"><summary>Capital accounts · '+esc(h.accounts[0].text)+'</summary>'+
 h.accounts.map(row=>'<p class="smallnote ht-note"><b>'+esc(row.date)+'</b> · '+esc(row.text)+'</p>').join('')+'</details>';
}

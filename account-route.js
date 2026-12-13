(() => {
 const q=new URLSearchParams(location.search),mode=q.get('account');
 const authHash=/^#(?:access_token|confirmation_token|recovery_token|invite_token|email_change_token|error)=/.test(location.hash);
 if(mode==='sign-in'||mode==='sign-up'||authHash)location.replace('/account/?mode='+ (mode==='sign-up'?'sign-up':'sign-in')+location.hash);
})();
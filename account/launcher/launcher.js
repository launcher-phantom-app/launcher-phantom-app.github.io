const status=document.getElementById('status')
const form=document.getElementById('login')
const email=document.getElementById('email')
const password=document.getElementById('password')
const submit=document.getElementById('submit')
const params=new URLSearchParams(location.hash.slice(1))
const portText=params.get('port')||''
const state=params.get('state')||''
history.replaceState(null,'',location.pathname)
const port=Number(portText)
const valid=window.top===window.self&&location.origin==='https://launcher-phantom-app.github.io'&&params.getAll('port').length===1&&params.getAll('state').length===1&&[...params.keys()].length===2&&/^[0-9]{1,5}$/.test(portText)&&Number.isInteger(port)&&port>=1024&&port<=65535&&/^[a-f0-9]{64}$/.test(state)
const auth='https://launcher-phantom-app.netlify.app/.netlify/identity'
let active=false
function message(text,error=false){status.textContent=text;status.dataset.error=String(error)}
if(valid){form.hidden=false;message('Войди с помощью своего аккаунта Phantom.')}
else{message('Запрос приложения отсутствует или истёк. Открой «Войти через сайт» в лаунчере.',true)}
form.addEventListener('submit',async e=>{
 e.preventDefault()
 if(!valid||active||!form.reportValidity())return
 active=true;submit.disabled=true;email.disabled=true;password.disabled=true
 let refresh=''
 try{
  message('Проверяем аккаунт…')
  const body=new URLSearchParams({grant_type:'password',username:email.value.trim(),password:password.value})
  const response=await fetch(auth+'/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body,cache:'no-store',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(20000)})
  body.delete('password')
  password.value=''
  if(!response.ok)throw Error(response.status===400||response.status===401?'Неверная почта, пароль или неподтверждённый аккаунт.':'Сервис аккаунтов временно недоступен.')
  const session=await response.json()
  refresh=session.refresh_token
  if(typeof refresh!=='string'||refresh.length<1||refresh.length>2560)throw Error('Сервис вернул некорректную сессию.')
  session.access_token=null;session.refresh_token=null
  message('Подключаем лаунчер…')
  let completion
  try{
   completion=await fetch('http://127.0.0.1:'+port+'/complete',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({state,refresh_token:refresh}),cache:'no-store',credentials:'omit',redirect:'error',mode:'cors',signal:AbortSignal.timeout(40000)})
  }catch{throw Error('Лаунчер недоступен или запрос истёк. Открой вход через сайт в приложении ещё раз.')}
  if(!completion.ok||(await completion.json()).ok!==true)throw Error('Лаунчер не подтвердил сессию. Начни вход заново.')
  form.hidden=true
  document.getElementById('heading').textContent='Вход выполнен'
  document.getElementById('description').textContent='Аккаунт подключён к Phantom App.'
  message('Вернись в лаунчер. Эту вкладку можно закрыть.')
 }catch(err){message(err instanceof Error?err.message:'Не удалось завершить вход.',true)}
 finally{refresh='';password.value='';active=false;submit.disabled=false;email.disabled=false;password.disabled=false}
})

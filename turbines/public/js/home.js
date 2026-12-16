var rotor = document.getElementById('rotor'), turbine = document.querySelector('.turbine');
var SLOW = 60, TOP = 720, speed = SLOW, angle = 0, last = null;
function spin(now){
  var dt = last === null ? 0 : Math.min((now - last) / 1000, 0.05);
  last = now;
  speed = SLOW + (speed - SLOW) * Math.exp(-dt / 4);
  angle = (angle + speed * dt) % 360;
  rotor.setAttribute('transform', 'rotate(' + angle + ')');
  requestAnimationFrame(spin);
}
requestAnimationFrame(spin);
function boost(){ speed = Math.min(speed + 180, TOP); }
turbine.addEventListener('click', boost);
turbine.addEventListener('keydown', function(e){
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); boost(); }
});

document.addEventListener('touchstart', function(){}, {passive:true});

var picks = document.querySelectorAll('.group');
picks.forEach(function(btn){
  btn.addEventListener('click', function(){
    var open = btn.getAttribute('aria-expanded') !== 'true';
    picks.forEach(function(b){
      var on = b === btn && open;
      b.setAttribute('aria-expanded', on);
      document.getElementById(b.getAttribute('aria-controls')).hidden = !on;
    });
  });
});

document.querySelector('.updates-link').addEventListener('click', function(e){
  e.preventDefault();
  document.getElementById('updates').scrollIntoView({behavior:'smooth'});
});

var who = document.querySelector('.who'), mission = document.getElementById('mission');
function showMission(on){ mission.hidden = !on; who.setAttribute('aria-expanded', on); }
who.addEventListener('click', function(){ showMission(mission.hidden); });
mission.querySelector('.close').addEventListener('click', function(){ showMission(false); });
document.addEventListener('click', function(e){
  if (!who.contains(e.target) && !mission.contains(e.target)) showMission(false);
});
document.addEventListener('keydown', function(e){ if (e.key === 'Escape') showMission(false); });

var copy = document.querySelector('.copy');
copy.addEventListener('click', function(){
  var code = document.getElementById('code').textContent;
  function failed(){ copy.textContent = 'Press and hold the code'; }
  if (!navigator.clipboard) return failed();
  navigator.clipboard.writeText(code).then(function(){ copy.textContent = 'Copied'; }, failed);
});

var today = new Date(); today.setHours(0,0,0,0);
document.querySelectorAll('.events li').forEach(function(li){
  if (new Date(li.dataset.end + 'T00:00:00') < today) li.hidden = true;
});
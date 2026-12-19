var rotor = document.getElementById('rotor'), turbine = document.querySelector('.turbine');
var SLOW = 60, TOP = 720, speed = SLOW, angle = 0, last = null;
var wave = document.getElementById('wave'), phase = 0;
function drawWave(){
  var path = '';
  for (var x = 5; x <= 275; x += 3){
    var y = 15 - 7.5 * Math.sin((x - 5) / 68 * 2 * Math.PI + phase);
    path += (path ? ' L' : 'M') + x + ' ' + y.toFixed(1);
  }
  wave.setAttribute('d', path);
}
function spin(now){
  var dt = last === null ? 0 : Math.min((now - last) / 1000, 0.05);
  last = now;
  speed = SLOW + (speed - SLOW) * Math.exp(-dt / 4);
  angle = (angle + speed * dt) % 360;
  rotor.setAttribute('transform', 'rotate(' + angle + ')');
  phase = (phase + speed * dt / 180 * 2 * Math.PI) % (2 * Math.PI);
  drawWave();
  requestAnimationFrame(spin);
}
requestAnimationFrame(spin);
function boost(){ speed = Math.min(speed + 180, TOP); }
turbine.addEventListener('mousedown', function(event){ event.preventDefault(); });
turbine.addEventListener('click', boost);
turbine.addEventListener('keydown', function(e){
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); boost(); }
});

document.addEventListener('touchstart', function(){}, {passive:true});

document.querySelector('.updates-link').addEventListener('click', function(e){
  e.preventDefault();
  document.getElementById('updates').scrollIntoView({behavior:'smooth'});
});

var copy = document.querySelector('.copy'), hint = copy.querySelector('.hint');
copy.addEventListener('click', function(){
  var code = document.getElementById('code').textContent;
  function failed(){ hint.textContent = '(press and hold)'; }
  if (!navigator.clipboard) return failed();
  navigator.clipboard.writeText(code).then(function(){ hint.textContent = '(copied)'; }, failed);
});

var down = document.querySelector('.more-below');
var poofing = null;
function checkArrow(){
  var hide = window.scrollY > 40 || document.documentElement.scrollHeight - window.innerHeight < 40;
  if (hide){
    if (down.hidden || poofing) return;
    down.classList.add('poof');
    poofing = setTimeout(function(){ down.hidden = true; down.classList.remove('poof'); poofing = null; }, 450);
  } else {
    if (poofing){ clearTimeout(poofing); poofing = null; down.classList.remove('poof'); }
    down.hidden = false;
  }
}
down.addEventListener('click', function(){ window.scrollBy({top: window.innerHeight * 0.8, behavior: 'smooth'}); });
window.addEventListener('scroll', checkArrow, {passive:true});
window.addEventListener('resize', checkArrow);
window.addEventListener('load', checkArrow);
checkArrow();

var groupTablist = document.querySelector('.group-tabs');
if (groupTablist){
  var groupTabs = Array.prototype.slice.call(groupTablist.querySelectorAll('[role="tab"]'));
  var groupPanels = groupTabs.map(function(tab){
    return document.getElementById(tab.getAttribute('aria-controls'));
  });
  function equalizeGroupRows(){
    var wasHidden = groupPanels.map(function(panel){ return panel.hidden; });
    groupPanels.forEach(function(panel){
      panel.hidden = false;
      Array.prototype.forEach.call(panel.querySelectorAll('.group-details tr'), function(row){
        row.style.height = '';
        row.style.minHeight = '';
      });
    });

    var rowCount = Math.max.apply(null, groupPanels.map(function(panel){
      return panel.querySelectorAll('.group-details tr').length;
    }));
    var rowHeights = [];
    for (var rowIndex = 0; rowIndex < rowCount; rowIndex++){
      rowHeights[rowIndex] = Math.max.apply(null, groupPanels.map(function(panel){
        var row = panel.querySelectorAll('.group-details tr')[rowIndex];
        return row ? row.getBoundingClientRect().height : 0;
      }));
    }

    var isStacked = window.matchMedia('(max-width: 600px)').matches;
    groupPanels.forEach(function(panel, panelIndex){
      Array.prototype.forEach.call(panel.querySelectorAll('.group-details tr'), function(row, rowIndex){
        var property = isStacked ? 'minHeight' : 'height';
        row.style[property] = rowHeights[rowIndex] + 'px';
      });
      panel.hidden = wasHidden[panelIndex];
    });
  }

  function selectGroup(tab){
    groupTabs.forEach(function(item){
      var selected = item === tab;
      item.classList.toggle('active', selected);
      item.setAttribute('aria-selected', String(selected));
      item.tabIndex = selected ? 0 : -1;
      document.getElementById(item.getAttribute('aria-controls')).hidden = !selected;
    });
    groupTablist.closest('.groups').dataset.activeGroup = tab.dataset.groupTab;
  }
  groupTablist.addEventListener('click', function(event){
    var tab = event.target.closest('[role="tab"]');
    if (tab) selectGroup(tab);
  });
  groupTablist.addEventListener('keydown', function(event){
    var current = event.target.closest('[role="tab"]');
    if (!current) return;
    var index = groupTabs.indexOf(current);
    if (event.key === 'ArrowRight') index = (index + 1) % groupTabs.length;
    else if (event.key === 'ArrowLeft') index = (index - 1 + groupTabs.length) % groupTabs.length;
    else if (event.key === 'Home') index = 0;
    else if (event.key === 'End') index = groupTabs.length - 1;
    else return;
    event.preventDefault();
    groupTabs[index].focus();
    selectGroup(groupTabs[index]);
  });
  equalizeGroupRows();
  window.addEventListener('resize', equalizeGroupRows);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(equalizeGroupRows);
}

var eventList = document.getElementById('event-list');
var calendarUrl = document.querySelector('.events').dataset.calendarUrl;

function unescapeICalText(value){
  return value.replace(/\\[nN]/g, '\n').replace(/\\,/g, ',').replace(/\\;/g, ';').replace(/\\\\/g, '\\');
}

function datePartsInZone(date, timeZone){
  var parts = new Intl.DateTimeFormat('en-US', {
    timeZone: timeZone,
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  }).formatToParts(date);
  var values = {};
  parts.forEach(function(part){
    if (part.type !== 'literal') values[part.type] = Number(part.value);
  });
  return values;
}

function parseICalDate(value, timeZone){
  var match = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/.exec(value);
  if (!match) return null;
  var parts = {
    year: Number(match[1]), month: Number(match[2]), day: Number(match[3]),
    hour: match[4] === undefined ? null : Number(match[4]),
    minute: match[5] === undefined ? null : Number(match[5]),
    second: match[6] === undefined ? 0 : Number(match[6])
  };
  if (match[7]){
    return datePartsInZone(new Date(Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second)), timeZone);
  }
  return parts;
}

function dateKey(parts){
  return parts.year + '-' + String(parts.month).padStart(2, '0') + '-' + String(parts.day).padStart(2, '0');
}

function parseCalendar(text){
  var unfolded = text.replace(/\r?\n[ \t]/g, '').split(/\r?\n/);
  var zoneLine = unfolded.find(function(line){ return line.indexOf('X-WR-TIMEZONE:') === 0; });
  var defaultZone = zoneLine ? zoneLine.slice('X-WR-TIMEZONE:'.length) : 'UTC';
  var events = [], current = null;

  unfolded.forEach(function(line){
    if (line === 'BEGIN:VEVENT'){
      current = {};
      return;
    }
    if (line === 'END:VEVENT'){
      if (current && current.start && current.end && current.summary){
        current.sortKey = dateKey(current.start) + String(current.start.hour || 0).padStart(2, '0') + String(current.start.minute || 0).padStart(2, '0');
        events.push(current);
      }
      current = null;
      return;
    }
    if (!current) return;

    var separator = line.indexOf(':');
    if (separator < 0) return;
    var descriptor = line.slice(0, separator).split(';');
    var name = descriptor[0];
    var value = line.slice(separator + 1);
    var zoneParameter = descriptor.find(function(parameter){ return parameter.indexOf('TZID=') === 0; });
    var eventZone = zoneParameter ? zoneParameter.slice(5) : defaultZone;

    if (name === 'DTSTART') current.start = parseICalDate(value, eventZone);
    if (name === 'DTEND') current.end = parseICalDate(value, eventZone);
    if (name === 'SUMMARY') current.summary = unescapeICalText(value);
    if (name === 'LOCATION') current.location = unescapeICalText(value);
  });

  return {events: events, timeZone: defaultZone};
}

function formatMonthDay(parts){
  return new Intl.DateTimeFormat('en-US', {month: 'short', day: 'numeric', timeZone: 'UTC'})
    .format(new Date(Date.UTC(parts.year, parts.month - 1, parts.day)));
}

function formatDateRange(start, end){
  if (dateKey(start) === dateKey(end)) return formatMonthDay(start);
  var startMonth = new Intl.DateTimeFormat('en-US', {month: 'short', timeZone: 'UTC'})
    .format(new Date(Date.UTC(start.year, start.month - 1, start.day)));
  if (start.year === end.year && start.month === end.month) return startMonth + ' ' + start.day + '-' + end.day;
  return formatMonthDay(start) + '-' + formatMonthDay(end);
}

function formatClock(parts){
  var hour = parts.hour % 12 || 12;
  return hour + ':' + String(parts.minute).padStart(2, '0');
}

function formatTimeRange(start, end){
  if (start.hour === null || end.hour === null) return '';
  var startPeriod = start.hour < 12 ? 'AM' : 'PM';
  var endPeriod = end.hour < 12 ? 'AM' : 'PM';
  if (startPeriod === endPeriod) return formatClock(start) + ' to ' + formatClock(end) + ' ' + endPeriod;
  return formatClock(start) + ' ' + startPeriod + ' to ' + formatClock(end) + ' ' + endPeriod;
}

function formatEventDetails(event){
  var startDay = new Intl.DateTimeFormat('en-US', {weekday: 'short', timeZone: 'UTC'})
    .format(new Date(Date.UTC(event.start.year, event.start.month - 1, event.start.day)));
  var endDay = new Intl.DateTimeFormat('en-US', {weekday: 'short', timeZone: 'UTC'})
    .format(new Date(Date.UTC(event.end.year, event.end.month - 1, event.end.day)));
  var weekday = startDay;
  if (dateKey(event.start) !== dateKey(event.end)){
    weekday = dateKey(event.end) === dateKey({year: event.start.year, month: event.start.month, day: event.start.day + 1})
      ? startDay + ' and ' + endDay
      : startDay + ' to ' + endDay;
  }
  return [weekday, formatTimeRange(event.start, event.end), event.location].filter(Boolean).join(', ');
}

function renderEvent(event){
  var item = document.createElement('li');
  item.dataset.end = dateKey(event.end);
  var when = document.createElement('span');
  when.className = 'when';
  when.textContent = formatDateRange(event.start, event.end);
  var details = document.createElement('span');
  var title = document.createElement('strong');
  title.textContent = event.summary;
  details.appendChild(title);
  var description = formatEventDetails(event);
  if (description){
    details.appendChild(document.createElement('br'));
    details.appendChild(document.createTextNode(description));
  }
  item.appendChild(when);
  item.appendChild(details);
  return item;
}

function showEventStatus(message){
  var item = document.createElement('li');
  item.className = 'event-status';
  item.textContent = message;
  eventList.replaceChildren(item);
}

fetch(calendarUrl, {cache: 'no-cache'}).then(function(response){
  if (!response.ok) throw new Error('Calendar feed returned ' + response.status);
  return response.text();
}).then(function(text){
  var calendar = parseCalendar(text);
  var today = dateKey(datePartsInZone(new Date(), calendar.timeZone));
  var upcoming = calendar.events.filter(function(event){ return dateKey(event.end) >= today; });
  upcoming.sort(function(a, b){ return a.sortKey.localeCompare(b.sortKey); });
  if (!upcoming.length){
    showEventStatus('No upcoming events.');
    return;
  }
  eventList.replaceChildren.apply(eventList, upcoming.map(renderEvent));
}).catch(function(error){
  console.error('Unable to load club events:', error);
  showEventStatus('Events are temporarily unavailable.');
}).finally(function(){
  eventList.setAttribute('aria-busy', 'false');
  checkArrow();
});

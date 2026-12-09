
(function () {
  'use strict';
  const FZ = (window.FZ = window.FZ || {});
  const KEY = 'fz_lang';

  const RU = {
    
    'Classes': 'Занятия', 'Trainers': 'Тренеры', 'Profile': 'Профиль', 'Manager report': 'Отчёт менеджера', 'Schedule': 'Расписание',
    'Log out': 'Выйти', 'Log in': 'Войти', 'Sign up': 'Регистрация', 'Loading...': 'Загрузка...', 'Save changes': 'Сохранить',
    'Something went wrong': 'Что-то пошло не так',
    
    'Train more.': 'Больше тренируйся.', 'Wait less.': 'Меньше жди.',
    'FitZone lets you see free places live, book or cancel in one click, and keep your history in one place.': 'FitZone показывает свободные места онлайн, позволяет записаться и отменить в один клик и хранит всю историю в одном месте.',
    'Free cancelling up to 2 hours before': 'Бесплатная отмена за 2 часа до занятия',
    'Evening classes at 18:00 and 20:00': 'Вечерние занятия в 18:00 и 20:00',
    'Strength, Cardio, HIIT, Pilates and Yoga': 'Силовые, кардио, HIIT, пилатес и йога',
    'Welcome back. Log in to book your next class.': 'С возвращением! Войдите, чтобы записаться на занятие.',
    'New here?': 'Впервые здесь?', 'Create an account': 'Создать аккаунт', 'Already registered?': 'Уже есть аккаунт?',
    'Create your account': 'Создайте аккаунт', 'One account to book, cancel and see your history.': 'Один аккаунт, чтобы записываться, отменять и видеть историю.',
    'Email': 'Эл. почта', 'Password': 'Пароль', 'Full name': 'Полное имя', 'Phone': 'Телефон', 'Membership plan': 'Абонемент',
    'At least 8 characters, with a letter and a digit.': 'Минимум 8 символов, буква и цифра.',
    'We store only your name, email, phone and a password hash. No card data.': 'Мы храним только имя, почту, телефон и хеш пароля. Данных карты нет.',
    
    'Book a class': 'Запись на занятие', 'Free places update live. Booking is saved at once.': 'Свободные места обновляются сразу. Запись сохраняется мгновенно.',
    'Book': 'Записаться', 'Booked': 'Вы записаны', 'Cancel': 'Отменить', 'Locked': 'Закрыто', 'Full': 'Мест нет', 'Leave list': 'Выйти из списка',
    'Join waiting list': 'В лист ожидания', 'Join a waiting list': 'В лист ожидания', 'Cancelling closes 2 hours before the class': 'Отмена закрывается за 2 часа до занятия',
    'All': 'Все', 'All trainers': 'Все тренеры', 'Any time': 'Любое время', 'Morning (07:00)': 'Утро (07:00)', 'Day (12:00)': 'День (12:00)',
    'Evening (18:00 and 20:00)': 'Вечер (18:00 и 20:00)', 'Only classes with free places': 'Только занятия со свободными местами',
    'Search class, trainer or room': 'Поиск: занятие, тренер или зал', 'Search': 'Поиск', 'Trainer': 'Тренер', 'Time of day': 'Время суток',
    'No classes match these filters.': 'Нет занятий по выбранным фильтрам.',
    'Booked. See you there!': 'Вы записаны. До встречи!', 'Booking cancelled': 'Запись отменена', 'You left the waiting list': 'Вы вышли из листа ожидания',
    'Book and cancel (free until 2 hours before)': 'Запись и отмена (бесплатно за 2 часа до начала)',
    
    'Your profile': 'Ваш профиль', 'Your details': 'Ваши данные', 'Email (cannot be changed)': 'Эл. почта (нельзя изменить)', 'Subscription': 'Абонемент',
    'Paid until': 'Оплачено до', 'Status': 'Статус', 'Plan': 'Тариф', 'Amount': 'Сумма', 'Date': 'Дата', 'Payments': 'Платежи', 'Result': 'Результат',
    'Pay in full or in part': 'Оплата полностью или частично', 'How much do you pay now?': 'Сколько вы платите сейчас?',
    'Full price': 'Полная цена', 'Half (50%)': 'Половина (50%)', 'A quarter (25%)': 'Четверть (25%)',
    'A partial payment adds time in proportion: half of the price gives half of the days.': 'Частичная оплата добавляет время пропорционально: половина цены даёт половину дней.',
    'Demo payment: no card is needed and nothing is charged. The site never stores card data.': 'Демо-оплата: карта не нужна, деньги не списываются. Сайт не хранит данные карты.',
    'Auto-renew': 'Автопродление', 'Renew automatically when it ends (demo, nothing is charged)': 'Продлевать автоматически после окончания (демо, ничего не списывается)',
    'Automatic renewal is on': 'Автопродление включено', 'No payments yet': 'Платежей пока нет', 'Payment received (demo). +': 'Оплата получена (демо). +',
    'PAID': 'ОПЛАЧЕНО', 'UNPAID': 'НЕ ОПЛАЧЕНО', 'TRIAL': 'ПРОБНЫЙ', 'INACTIVE': 'НЕАКТИВЕН', 'Paid': 'Оплачено', 'Unpaid': 'Не оплачено', 'Trial': 'Пробный',
    'Your next class': 'Ваше следующее занятие', 'No class booked yet. Choose one on the Classes page.': 'Занятий пока нет. Выберите на странице «Занятия».',
    'Upcoming classes': 'Предстоящие занятия', 'No upcoming classes. Book one on the Classes page.': 'Нет предстоящих занятий. Запишитесь на странице «Занятия».',
    'History': 'История', 'No history yet': 'Истории пока нет', 'Class': 'Занятие', 'When': 'Когда', 'Result': 'Результат', 'Rating': 'Оценка',
    'Rate classes and trainers': 'Оценивайте занятия и тренеров', 'After a class you attended you can rate it from 1 to 5 stars and leave a comment.': 'После посещённого занятия можно поставить от 1 до 5 звёзд и оставить комментарий.',
    'Rate': 'Оценить', 'Send rating': 'Отправить оценку', 'Choose from 1 to 5 stars': 'Выберите от 1 до 5 звёзд',
    'Comment (optional, up to 300 characters)': 'Комментарий (по желанию, до 300 символов)', 'Comment': 'Комментарий', 'Your rating': 'Ваша оценка',
    'Achievements': 'Достижения', 'Your level': 'Ваш уровень', 'Level, points and badges': 'Уровень, баллы и значки', 'classes attended': 'занятий посещено',
    'points': 'баллов', 'weekly streak': 'недель подряд', 'Earned': 'Получен', 'Top level reached': 'Достигнут высший уровень',
    'Messages': 'Сообщения', 'Mark all as read': 'Отметить прочитанным', 'No messages yet.': 'Сообщений пока нет.',
    'Change password': 'Смена пароля', 'Current password': 'Текущий пароль', 'New password': 'Новый пароль', 'Password changed': 'Пароль изменён', 'Profile saved': 'Профиль сохранён',
    'attended': 'посетил(а)', 'no-show': 'не пришёл', 'booked': 'записан(а)', 'cancelled': 'отменено', 'class cancelled': 'занятие отменено', 'Attended': 'Посетил(а)', 'No-show': 'Не пришёл(а)', 'Cancelled': 'Отменено',
    
    'Our trainers': 'Наши тренеры', 'Trainer profiles before you book': 'Профили тренеров перед записью', 'Know who teaches before you book. Demo profiles for this prototype.': 'Узнайте, кто ведёт занятие, до записи. Демо-профили для прототипа.',
    'Show reviews': 'Показать отзывы', 'Hide reviews': 'Скрыть отзывы', 'No ratings yet': 'Оценок пока нет',
    'Nobody has rated this trainer yet. Attend a class and be the first.': 'Этого тренера ещё никто не оценил. Посетите занятие и будьте первым.',
    
    'Sessions': 'Занятия', 'Subscriptions': 'Абонементы', 'Unpaid members': 'Неоплаченные участники', 'Latest feedback': 'Последние отзывы', 'No feedback yet': 'Отзывов пока нет',
    'Show low ratings only': 'Только низкие оценки', 'Show all ratings': 'Показать все оценки', 'Average rating': 'Средняя оценка', 'Fill rate': 'Заполняемость',
    'Fill rate by time slot': 'Заполняемость по времени', 'By class': 'По занятиям', 'By trainer': 'По тренерам', 'Revenue, 30 days': 'Доход за 30 дней',
    'Revenue by plan (last 30 days, demo)': 'Доход по тарифам (30 дней, демо)', 'Sessions that need a decision': 'Занятия, требующие решения', 'Sessions needing action': 'Занятия, требующие действий',
    'Sessions finished': 'Проведено занятий', 'Cancellation rate': 'Доля отмен', 'No-show rate': 'Доля неявок', 'Waiting lists': 'Листы ожидания', 'Next 14 days': 'Ближайшие 14 дней',
    'Classes this fortnight': 'Занятия на две недели', 'Attendance: finished classes': 'Посещаемость: завершённые занятия', 'New class': 'Новое занятие', 'Create class': 'Создать занятие',
    'Create classes, cancel a class (members are told at once) and mark who came.': 'Создавайте занятия, отменяйте (участники узнают сразу) и отмечайте, кто пришёл.',
    'Open a class and mark each person. An attended class gives +10 points, a no-show -5.': 'Откройте занятие и отметьте каждого. Посещение даёт +10 баллов, неявка −5.',
    'Cancel class': 'Отменить занятие', 'Class created': 'Занятие создано', 'Click again to confirm': 'Нажмите ещё раз для подтверждения',
    'Room': 'Зал', 'Places': 'Места', 'Fill': 'Заполн.', 'Start': 'Начало', 'Minutes': 'Минуты', 'Trainer and room': 'Тренер и зал', 'Member': 'Участник', 'Waiting': 'В очереди', 'Flag': 'Пометка', 'Session': 'Занятие', 'Zone': 'Зона',
    'Finished sessions in the last 14 days. Target fill rate 70%. Demo data.': 'Завершённые занятия за 14 дней. Целевая заполняемость 70%. Демо-данные.',
    'No classes in the next 14 days': 'Нет занятий в ближайшие 14 дней', 'No finished classes in the last 14 days.': 'Нет завершённых занятий за 14 дней.', 'No members': 'Нет участников',
    'Nobody booked this class.': 'На это занятие никто не записан.', 'Only staff can open this page': 'Эту страницу могут открыть только сотрудники',
    
    'Log in · FitZone Gym Booking': 'Вход · FitZone', 'Sign up · FitZone Gym Booking': 'Регистрация · FitZone', 'Sessions · FitZone Gym Booking': 'Занятия · FitZone',
    'Trainers · FitZone Gym Booking': 'Тренеры · FitZone', 'Profile · FitZone Gym Booking': 'Профиль · FitZone', 'Manager report · FitZone Gym Booking': 'Отчёт менеджера · FitZone', 'Schedule · FitZone Gym Booking': 'Расписание · FitZone',
    
    'Please log in': 'Пожалуйста, войдите', 'Invalid email or password': 'Неверная почта или пароль', 'Enter email and password': 'Введите почту и пароль',
    'This email is already registered': 'Эта почта уже зарегистрирована', 'Enter a valid email': 'Введите корректную почту', 'Enter your full name': 'Введите полное имя',
    'Enter a valid phone number': 'Введите корректный телефон', 'Choose a membership plan': 'Выберите абонемент', 'Current password is wrong': 'Текущий пароль неверный',
    'You already booked this session': 'Вы уже записаны на это занятие', 'This session has already started': 'Это занятие уже началось', 'This class has already started': 'Это занятие уже началось',
    'This class was cancelled': 'Это занятие отменено', 'This class is already cancelled': 'Это занятие уже отменено', 'Your membership has expired. Renew it in your profile': 'Срок абонемента истёк. Продлите его в профиле',
    'Booking not found or cannot be cancelled': 'Запись не найдена или её нельзя отменить', 'Booking not found': 'Запись не найдена', 'You are already on the waiting list': 'Вы уже в листе ожидания',
    'You are not on this waiting list': 'Вас нет в этом листе ожидания', 'There are free places: book directly': 'Есть свободные места: запишитесь напрямую', 'Session not found': 'Занятие не найдено',
    'You can rate only classes you attended': 'Оценить можно только посещённое занятие', 'You already rated this class': 'Вы уже оценили это занятие', 'Rating must be from 1 to 5 stars': 'Оценка должна быть от 1 до 5 звёзд',
    'Comment is too long (300 characters at most)': 'Комментарий слишком длинный (не более 300 символов)', 'You do not have permission for this': 'У вас нет прав на это действие',
    'Too many attempts. Try again in 15 minutes': 'Слишком много попыток. Повторите через 15 минут', 'Amount must be a number with at most 2 decimals': 'Сумма должна быть числом не более чем с 2 знаками после запятой',
    'The start time must be in the future': 'Время начала должно быть в будущем', 'Unknown class, trainer or room': 'Неизвестное занятие, тренер или зал', 'Choose class, trainer and room': 'Выберите занятие, тренера и зал',
    // new in week 15: edit and delete classes, search
    'Edit': 'Изменить',
    'Delete': 'Удалить',
    'Click again to delete': 'Нажмите ещё раз, чтобы удалить',
    'Stop editing': 'Закончить изменение',
    'Class deleted.': 'Занятие удалено.',
    'Class updated. Booked members were told about the change.': 'Занятие изменено. Записанные участники получили уведомление.',
    'Search members by name, plan or status': 'Поиск участников: имя, тариф или статус',
    'Search trainers by name or speciality': 'Поиск тренеров: имя или специальность',
    'Search members': 'Поиск участников',
    'Search trainers': 'Поиск тренеров',
    'This class has bookings. Cancel it instead of deleting it': 'На это занятие есть записи. Отмените его вместо удаления',
    'Invalid session': 'Неверное занятие',
    'Invalid capacity': 'Неверное число мест',
    'Invalid duration min': 'Неверная длительность',
    'Invalid class id': 'Неверное занятие',
    'Invalid trainer id': 'Неверный тренер',
    'Invalid room id': 'Неверный зал',
  };

  
  const PATTERNS = [
    [/^Editing (.+)\. Change the fields and press Save changes\.$/, (m) => 'Изменение: ' + m[1] + '. Поменяйте поля и нажмите «Сохранить».'],
    [/^Capacity cannot be lower than the (\d+) places already booked$/, (m) => 'Мест не может быть меньше, чем уже записано: ' + m[1]],
    [/^Your class was changed by the gym\. Now: (.+)\.$/, (m) => 'Зал изменил ваше занятие. Теперь: ' + m[1] + '.'],
    [/^(\d+) places left$/, (m) => m[1] + ' мест осталось'],
    [/^Almost full$/, () => 'Почти нет мест'],
    [/^Full · (\d+) waiting$/, (m) => 'Мест нет · ждут ' + m[1]],
    [/^Waiting list #(\d+)$/, (m) => 'Лист ожидания №' + m[1]],
    [/^waiting list #(\d+)$/, (m) => 'лист ожидания №' + m[1]],
    [/^Hello, (.+)$/, (m) => 'Привет, ' + m[1]],
    [/^Paid until (.+)$/, (m) => 'Оплачено до ' + m[1]],
    [/^Trial until (.+)$/, (m) => 'Пробный период до ' + m[1]],
    [/^Unpaid · ended (.+)$/, (m) => 'Не оплачено · закончился ' + m[1]],
    [/^Pay \$([\d.]+) · (.+)$/, (m) => 'Оплатить $' + m[1] + ' · ' + m[2]],
    [/^Payment received \(demo\)\. \+(\d+) days\. Membership paid until (.+)$/, (m) => 'Оплата получена (демо). +' + m[1] + ' дн. Абонемент оплачен до ' + m[2]],
    [/^Automatic renewal is off\. Your paid time stays valid until (.+)$/, (m) => 'Автопродление выключено. Оплаченное время действует до ' + m[1]],
    [/^You are number (\d+) on the waiting list\. We will book you when a place is free\.$/, (m) => 'Вы №' + m[1] + ' в листе ожидания. Мы запишем вас, когда освободится место.'],
    [/^Thank you! Your rating for (.+) was saved\.$/, (m) => 'Спасибо! Ваша оценка для ' + m[1] + ' сохранена.'],
    [/^Rate (.+) with (.+)$/, (m) => 'Оценить: ' + m[1] + ', тренер ' + m[2]],
    [/^(.+) with (.+), (.+) \(in (\d+) (hours|days)\)$/, (m) => m[1] + ', тренер ' + m[2] + ', ' + m[3] + ' (через ' + m[4] + (m[5] === 'hours' ? ' ч)' : ' дн.)')],
    [/^\((\d+) ratings\)$/, (m) => '(оценок: ' + m[1] + ')'],
    [/^(\d+) classes in 14 days$/, (m) => m[1] + ' занятий за 14 дней'],
    [/^(\d+) of (\d+) stars?$/, (m) => m[1] + ' из ' + m[2]],
    [/^(\d+) of (\d+)$/, (m) => m[1] + ' из ' + m[2]],
    [/^\+(\d+) points for every attended class, (-?\d+) for a no-show\.$/, (m) => '+' + m[1] + ' баллов за каждое посещённое занятие, ' + m[2] + ' за неявку.'],
    [/^Target (.+)$/, (m) => 'Цель ' + m[1]],
    [/^(\d+) weeks?$/, (m) => m[1] + ' нед.'],
  ];

  const lang = () => { try { return localStorage.getItem(KEY) === 'ru' ? 'ru' : 'en'; } catch (e) { return 'en'; } };
  FZ.lang = lang;

  function tr(text) {
    const t = text.trim();
    if (!t) return text;
    let out = RU[t];
    if (out === undefined) for (const [re, fn] of PATTERNS) { const m = t.match(re); if (m) { out = fn(m); break; } }
    return out === undefined ? text : text.replace(t, out);
  }

  const ATTRS = ['placeholder', 'title', 'aria-label'];
  function walk(node) {
    if (node.nodeType === 3) {
      const p = node.parentNode && node.parentNode.nodeName;
      if (p === 'SCRIPT' || p === 'STYLE') return;
      const v = tr(node.nodeValue);
      if (v !== node.nodeValue) node.nodeValue = v;
    } else if (node.nodeType === 1) {
      ATTRS.forEach((a) => { if (node.hasAttribute(a)) { const v = tr(node.getAttribute(a)); if (v !== node.getAttribute(a)) node.setAttribute(a, v); } });
      node.childNodes.forEach(walk);
    }
  }

  function start() {
    document.documentElement.lang = lang();
    if (lang() !== 'ru') return;
    document.title = tr(document.title);
    walk(document.body);
    let busy = false;
    new MutationObserver((list) => {
      if (busy) return;
      busy = true; 
      list.forEach((r) => { if (r.type === 'characterData') walk(r.target); r.addedNodes.forEach(walk); if (r.type === 'attributes') walk(r.target); });
      busy = false;
    }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }

  
  FZ.langSwitch = function () {
    const box = document.createElement('span');
    box.className = 'lang';
    ['en', 'ru'].forEach((l) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = l.toUpperCase();
      b.className = 'chip small' + (lang() === l ? ' on' : '');
      b.setAttribute('aria-label', l === 'ru' ? 'Русский' : 'English');
      b.addEventListener('click', () => { try { localStorage.setItem(KEY, l); } catch (e) { /* ignore */ } location.reload(); });
      box.appendChild(b);
    });
    return box;
  };

  FZ.i18n = { RU, PATTERNS, tr };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(start, 0));
  else setTimeout(start, 0);
})();

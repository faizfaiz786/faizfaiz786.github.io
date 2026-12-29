(function () {
  'use strict';

  /* ------------------------------------------------------------------------
     Mobile navigation drawer
     ------------------------------------------------------------------------ */
  const navToggle = document.getElementById('nav-toggle');
  const primaryNav = document.getElementById('primary-nav');
  const navLinks = Array.from(document.querySelectorAll('.nav-link'));

  function setMenuOpen(isOpen) {
    if (!navToggle || !primaryNav) return;
    navToggle.setAttribute('aria-expanded', String(isOpen));
    primaryNav.classList.toggle('open', isOpen);
  }

  if (navToggle && primaryNav) {
    navToggle.addEventListener('click', function () {
      const isExpanded = navToggle.getAttribute('aria-expanded') === 'true';
      setMenuOpen(!isExpanded);
    });

    navLinks.forEach(function (link) {
      link.addEventListener('click', function () {
        setMenuOpen(false);
      });
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') {
        setMenuOpen(false);
      }
    });

    document.addEventListener('click', function (event) {
      if (
        primaryNav.classList.contains('open') &&
        !primaryNav.contains(event.target) &&
        !navToggle.contains(event.target)
      ) {
        setMenuOpen(false);
      }
    });
  }

  /* ------------------------------------------------------------------------
     Active section highlight on scroll
     ------------------------------------------------------------------------ */
  const sections = navLinks
    .map(function (link) {
      const href = link.getAttribute('href');
      return href && href.startsWith('#') ? document.querySelector(href) : null;
    })
    .filter(Boolean);

  function setActiveLink(activeId) {
    navLinks.forEach(function (link) {
      const isActive = link.getAttribute('href') === '#' + activeId;
      link.classList.toggle('active', isActive);
      if (isActive) {
        link.setAttribute('aria-current', 'page');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  }

  if ('IntersectionObserver' in window && sections.length > 0) {
    const observer = new IntersectionObserver(
      function (entries) {
        const visible = entries
          .filter(function (entry) {
            return entry.isIntersecting;
          })
          .sort(function (a, b) {
            return b.intersectionRatio - a.intersectionRatio;
          });

        if (visible.length > 0) {
          setActiveLink(visible[0].target.id);
        }
      },
      {
        rootMargin: '-22% 0px -60% 0px',
        threshold: [0.05, 0.2, 0.5]
      }
    );

    sections.forEach(function (section) {
      observer.observe(section);
    });
  }

  /* ------------------------------------------------------------------------
     Honest handling for placeholder "#" links (prevents abrupt scroll jump)
     ------------------------------------------------------------------------ */
  const placeholderLinks = Array.from(document.querySelectorAll('.placeholder-link'));
  const notice = document.getElementById('placeholder-notice');
  let noticeTimer = null;

  function showNotice(message) {
    if (!notice) return;
    notice.textContent = message;
    notice.hidden = false;
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(function () {
      notice.hidden = true;
    }, 3500);
  }

  placeholderLinks.forEach(function (link) {
    if (link.getAttribute('href') !== '#') return;
    link.addEventListener('click', function (event) {
      event.preventDefault();
      const label = link.getAttribute('data-placeholder-label') || 'Link';
      showNotice(label + ' has not been added yet.');
    });
  });

  /* ------------------------------------------------------------------------
     Copy email button helper
     ------------------------------------------------------------------------ */
  function copyText(value, onDone) {
    if (!value) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(value).then(onDone).catch(function () {
        showNotice('Email: ' + value);
      });
    } else {
      const temp = document.createElement('textarea');
      temp.value = value;
      temp.setAttribute('readonly', '');
      temp.style.position = 'absolute';
      temp.style.left = '-9999px';
      document.body.appendChild(temp);
      temp.select();
      try {
        document.execCommand('copy');
        onDone();
      } catch (err) {
        showNotice('Email: ' + value);
      }
      document.body.removeChild(temp);
    }
  }

  const copyEmailBtn = document.getElementById('copy-email-btn');
  if (copyEmailBtn) {
    copyEmailBtn.addEventListener('click', function () {
      const value = copyEmailBtn.getAttribute('data-copy') || '';
      copyText(value, function () {
        copyEmailBtn.textContent = 'Copied';
        showNotice('Copied email: ' + value);
        setTimeout(function () {
          copyEmailBtn.textContent = 'Copy';
        }, 2000);
      });
    });
  }

  /* ------------------------------------------------------------------------
     Contact form validation & confirmation message
     ------------------------------------------------------------------------ */
  const contactForm = document.getElementById('contact-form');
  const formSuccess = document.getElementById('form-success');

  if (contactForm) {
    const fields = {
      name: {
        input: document.getElementById('name'),
        error: document.getElementById('name-error'),
        validate: function (value) {
          if (!value) return 'Please enter your name.';
          if (value.length < 2) return 'Name must be at least 2 characters.';
          return '';
        }
      },
      email: {
        input: document.getElementById('email'),
        error: document.getElementById('email-error'),
        validate: function (value) {
          if (!value) return 'Please enter your email address.';
          const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
          if (!emailPattern.test(value)) {
            return 'Please enter a valid email address.';
          }
          return '';
        }
      },
      subject: {
        input: document.getElementById('subject'),
        error: document.getElementById('subject-error'),
        validate: function (value) {
          if (!value) return 'Please enter a subject.';
          if (value.length < 3) return 'Subject must be at least 3 characters.';
          return '';
        }
      },
      message: {
        input: document.getElementById('message'),
        error: document.getElementById('message-error'),
        validate: function (value) {
          if (!value) return 'Please enter your message.';
          if (value.length < 10) return 'Message must be at least 10 characters.';
          return '';
        }
      }
    };

    function validateField(key) {
      const field = fields[key];
      const value = field.input.value.trim();
      const message = field.validate(value);

      field.error.textContent = message;
      field.input.setAttribute('aria-invalid', String(Boolean(message)));
      return !message;
    }

    Object.keys(fields).forEach(function (key) {
      fields[key].input.addEventListener('blur', function () {
        validateField(key);
      });

      fields[key].input.addEventListener('input', function () {
        if (fields[key].input.getAttribute('aria-invalid') === 'true') {
          validateField(key);
        }
        if (formSuccess && !formSuccess.hidden) {
          formSuccess.hidden = true;
        }
      });
    });

    contactForm.addEventListener('submit', function (event) {
      event.preventDefault();

      let firstInvalid = null;
      let isValid = true;

      Object.keys(fields).forEach(function (key) {
        const valid = validateField(key);
        if (!valid) {
          isValid = false;
          if (!firstInvalid) {
            firstInvalid = fields[key].input;
          }
        }
      });

      if (!isValid) {
        if (formSuccess) formSuccess.hidden = true;
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      const nameVal = fields.name.input.value.trim();
      const emailVal = fields.email.input.value.trim();
      const subjectVal = fields.subject.input.value.trim();
      const messageVal = fields.message.input.value.trim();

      const fullBody = messageVal + '\n\n---\nFrom: ' + nameVal + ' (' + emailVal + ')';
      const mailtoLink = document.getElementById('success-mailto-link');
      const gmailLink = document.getElementById('success-gmail-link');
      const ownerEmail = 'mohamedfaize7929@gmail.com';

      if (mailtoLink) {
        mailtoLink.setAttribute(
          'href',
          'mailto:' +
            ownerEmail +
            '?subject=' +
            encodeURIComponent(subjectVal) +
            '&body=' +
            encodeURIComponent(fullBody)
        );
      }

      if (gmailLink) {
        gmailLink.setAttribute(
          'href',
          'https://mail.google.com/mail/?view=cm&fs=1&to=' +
            encodeURIComponent(ownerEmail) +
            '&su=' +
            encodeURIComponent(subjectVal) +
            '&body=' +
            encodeURIComponent(fullBody)
        );
      }

      contactForm.reset();
      Object.keys(fields).forEach(function (key) {
        fields[key].error.textContent = '';
        fields[key].input.setAttribute('aria-invalid', 'false');
      });

      if (formSuccess) {
        formSuccess.hidden = false;
      }
    });
  }
})();

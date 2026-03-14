// pages/HelpSupport.jsx
import React, { useState } from 'react';
import Header from '../components/header';
import Footer from '../components/footer';
import {
  FaEnvelope,
  FaPhone,
  FaCheckCircle,
  FaPaperPlane,
  FaSearch,
  FaBook,
  FaClock
} from 'react-icons/fa';
import styles from '../styles/helpSupport.module.css';

const HelpSupport = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [activeFaq, setActiveFaq] = useState(null);
  const [contactForm, setContactForm] = useState({
    name: '',
    email: '',
    subject: '',
    message: ''
  });
  const [formSubmitted, setFormSubmitted] = useState(false);

  // FAQ data
  const faqs = [
    {
      category: 'Account Management',
      questions: [
        {
          q: 'How do I reset my password?',
          a: 'Go to the login page and click "Forgot Password". Follow the instructions sent to your email to reset your password.'
        },
        {
          q: 'How do I update my profile information?',
          a: 'Navigate to your profile page by clicking on your name in the top right corner. You can edit your personal information there.'
        },
        {
          q: 'I\'m locked out of my account. What should I do?',
          a: 'Contact your system administrator or use the "Forgot Password" option. If issues persist, reach out to our support team.'
        }
      ]
    },
    {
      category: 'Student Management',
      questions: [
        {
          q: 'How do I add a new student?',
          a: 'Go to the Students section and click "Add New Student". Fill in the required information and click Save.'
        },
        {
          q: 'Can I import multiple students at once?',
          a: 'Yes, use the "Bulk Import" feature in the Students section. Download the template, fill in your data, and upload the CSV file.'
        },
        {
          q: 'How do I generate student reports?',
          a: 'Navigate to Reports section, select the student, choose the report type and date range, then click Generate.'
        }
      ]
    },
    {
      category: 'Course Management',
      questions: [
        {
          q: 'How do I create a new course?',
          a: 'Go to Courses > Add New Course. Enter course details, assign instructors, and set schedules.'
        },
        {
          q: 'How do I enroll students in a course?',
          a: 'Open the course details page, click "Enroll Students", search for students, and select them for enrollment.'
        }
      ]
    },
    {
      category: 'Technical Issues',
      questions: [
        {
          q: 'What browsers are supported?',
          a: 'We support the latest versions of Chrome, Firefox, Safari, and Edge for optimal performance.'
        },
        {
          q: 'The page is loading slowly. What can I do?',
          a: 'Clear your browser cache, check your internet connection, or try accessing during off-peak hours.'
        }
      ]
    }
  ];

  // Contact methods (Email and Phone only - Live Chat removed)
  const contactMethods = [
    {
      icon: <FaEnvelope />,
      title: 'Email Support',
      details: 'support@kjh.edu',
      response: '24-48 hour response',
      action: 'Send Email'
    },
    {
      icon: <FaPhone />,
      title: 'Phone Support',
      details: '+1 (555) 123-4567',
      response: 'Mon-Fri, 9AM-5PM',
      action: 'Call Now'
    }
  ];

  const handleSearch = (e) => {
    e.preventDefault();
    console.log('Searching for:', searchTerm);
  };

  const toggleFaq = (index) => {
    setActiveFaq(activeFaq === index ? null : index);
  };

  const handleContactChange = (e) => {
    const { name, value } = e.target;
    setContactForm(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleContactSubmit = (e) => {
    e.preventDefault();
    console.log('Contact form submitted:', contactForm);
    setFormSubmitted(true);
    setTimeout(() => setFormSubmitted(false), 5000);
    // Reset form
    setContactForm({
      name: '',
      email: '',
      subject: '',
      message: ''
    });
  };

  return (
    <>
      <Header />
      <div className={styles.helpPage}>
        <div className={styles.whiteContainer}>
          
          {/* Header */}
          <div className={styles.header}>
            <h1 className={styles.pageTitle}>Help & Support</h1>
            <p className={styles.pageSubtitle}>
              Find answers to common questions or get in touch with our support team
            </p>
          </div>

          {/* Search Bar */}
          <div className={styles.searchSection}>
            <form onSubmit={handleSearch} className={styles.searchForm}>
              <FaSearch className={styles.searchIcon} />
              <input
                type="text"
                placeholder="Search for help articles, FAQs, or topics..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className={styles.searchInput}
              />
              <button type="submit" className={styles.searchButton}>
                Search
              </button>
            </form>
          </div>

          {/* FAQ Section */}
          <div className={styles.faqSection}>
            <h2>Frequently Asked Questions</h2>
            
            {faqs.map((category, catIndex) => (
              <div key={catIndex} className={styles.faqCategory}>
                <h3>{category.category}</h3>
                <div className={styles.faqList}>
                  {category.questions.map((faq, qIndex) => {
                    const globalIndex = `${catIndex}-${qIndex}`;
                    return (
                      <div key={qIndex} className={styles.faqItem}>
                        <button
                          className={styles.faqQuestion}
                          onClick={() => toggleFaq(globalIndex)}
                        >
                          <span>{faq.q}</span>
                          <span className={styles.faqIcon}>
                            {activeFaq === globalIndex ? '−' : '+'}
                          </span>
                        </button>
                        {activeFaq === globalIndex && (
                          <div className={styles.faqAnswer}>
                            <p>{faq.a}</p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}

            <div className={styles.viewAllFaqs}>
              <button className={styles.viewAllButton}>
                View All FAQs <FaBook />
              </button>
            </div>
          </div>

          {/* Contact Support */}
          <div className={styles.contactSection}>
            <h2>Contact Support</h2>
            
            <div className={styles.contactMethods}>
              {contactMethods.map((method, index) => (
                <div key={index} className={styles.contactCard}>
                  <div className={styles.contactIcon}>{method.icon}</div>
                  <h3>{method.title}</h3>
                  <p className={styles.contactDetail}>{method.details}</p>
                  <p className={styles.contactResponse}>{method.response}</p>
                  
                </div>
              ))}
            </div>

        
          </div>

          {/* System Status */}
          <div className={styles.systemStatus}>
            <h3>System Status</h3>
            <div className={styles.statusIndicators}>
              <div className={styles.statusItem}>
                <span className={styles.statusDot}></span>
                <span>Main System: Operational</span>
              </div>
              <div className={styles.statusItem}>
                <span className={styles.statusDot}></span>
                <span>Database: Operational</span>
              </div>
              <div className={styles.statusItem}>
                <span className={styles.statusDot}></span>
                <span>API Services: Operational</span>
              </div>
              <div className={styles.statusItem}>
                <span className={styles.statusDot}></span>
                <span>Email Service: Operational</span>
              </div>
            </div>
            <p className={styles.lastUpdated}>Last updated: Just now</p>
          </div>

          {/* Footer */}
          <div className={styles.footer}>
            <p>Need immediate assistance? Call our support hotline: +1 (555) 123-4567</p>
            <p className={styles.footerDescription}>
              Our support team is available Monday through Friday, 9AM to 5PM EST.
              For emergencies, please contact your system administrator.
            </p>
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
};

export default HelpSupport;
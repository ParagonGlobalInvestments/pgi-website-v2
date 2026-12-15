'use client';

import { motion } from 'framer-motion';
import ShinyText from '@/components/reactbits/TextAnimations/ShinyText/ShinyText';
import DecryptedText from '@/components/reactbits/TextAnimations/DecryptedText/DecryptedText';
import {
  fadeIn,
  staggerContainer,
  memberItem,
  buttonHover,
} from '@/lib/animations';

const cardItem = memberItem;

export default function Contact() {
  return (
    <div className="bg-navy text-white min-h-screen">
      <div className="container mx-auto py-16 md:py-24 lg:py-32 px-4">
        {/* Page header */}
        <motion.section
          className="text-center mb-16 md:mb-20 lg:mb-24"
          initial="hidden"
          animate="visible"
          variants={fadeIn}
        >
          <h1 className="text-2xl md:text-3xl lg:text-4xl xl:text-5xl font-light mb-6 md:mb-8 text-white">
            <ShinyText
              text="Let's Get in Touch"
              className="text-2xl md:text-3xl lg:text-4xl xl:text-5xl font-normal"
            />
          </h1>
          <p className="text-base md:text-lg lg:text-xl text-gray-300 max-w-4xl mx-auto font-light leading-relaxed">
            Contact Paragon Global Investments through our official social
            pages.
          </p>
        </motion.section>

        <div className="max-w-7xl mx-auto">
          <motion.div
            className="grid grid-cols-1 lg:grid-cols-2 gap-8 md:gap-12"
            variants={staggerContainer}
            initial="hidden"
            animate="visible"
          >
            <motion.div
              variants={cardItem}
              className="bg-darkNavy p-6 md:p-8 rounded-lg shadow-xl border border-gray-700"
            >
              <h2 className="text-xl md:text-2xl lg:text-3xl font-medium mb-4">
                Contact Us
              </h2>
              <p className="text-gray-300 mb-6 text-sm md:text-base font-light leading-relaxed">
                The contact form is unavailable. Use one of the official contact
                links on this page to get in touch.
              </p>
              <motion.a
                href="#other-contacts"
                className="inline-block px-6 py-3 bg-pgi-light-blue text-white font-medium rounded-md text-sm md:text-base"
                whileHover={buttonHover}
                whileTap={{ scale: 0.98 }}
              >
                See contact links
              </motion.a>
            </motion.div>

            {/* Right column - Contact info */}
            <div className="space-y-6 md:space-y-8">
              {/* Chapter info card */}
              <motion.div
                variants={cardItem}
                className="bg-darkNavy p-6 md:p-8 rounded-lg shadow-xl border border-gray-700 hover:border-pgi-light-blue transition-colors duration-300"
                whileHover={{ y: -5, transition: { duration: 0.2 } }}
              >
                <h2 className="text-xl md:text-2xl lg:text-3xl font-medium text-white mb-4 md:mb-6">
                  <DecryptedText
                    text="Start a Chapter"
                    sequential={true}
                    revealDirection="start"
                    animateOn="view"
                    speed={50}
                    useOriginalCharsOnly={true}
                    className="text-xl md:text-2xl lg:text-3xl font-medium text-white"
                  />
                </h2>
                <p className="text-gray-300 mb-6 md:mb-8 text-sm md:text-base font-light leading-relaxed">
                  If you&apos;re interested in starting a Paragon chapter at
                  your school, use the contact links below and mention your
                  school.
                </p>
                <motion.a
                  href="#other-contacts"
                  className="inline-block px-6 py-3 bg-pgi-light-blue text-white font-medium rounded-md text-sm md:text-base"
                  whileHover={buttonHover}
                  whileTap={{ scale: 0.98 }}
                >
                  See chapter contact links
                </motion.a>
              </motion.div>

              {/* Contact info card */}
              <motion.div
                id="other-contacts"
                variants={cardItem}
                className="bg-darkNavy p-6 md:p-8 rounded-lg shadow-xl border border-gray-700 hover:border-pgi-light-blue transition-colors duration-300"
                whileHover={{ y: -5, transition: { duration: 0.2 } }}
              >
                <h2 className="text-xl md:text-2xl lg:text-3xl font-medium text-white mb-4 md:mb-6">
                  <DecryptedText
                    text="Other Contacts"
                    sequential={true}
                    revealDirection="start"
                    animateOn="view"
                    speed={50}
                    useOriginalCharsOnly={true}
                    className="text-xl md:text-2xl lg:text-3xl font-medium text-white"
                  />
                </h2>
                <div className="space-y-4">
                  <div>
                    <p className="text-gray-300 mb-4 text-sm md:text-base font-light">
                      Connect with us:
                    </p>
                    <div className="flex space-x-4">
                      <motion.a
                        href="https://www.linkedin.com/company/paragoninvestments"
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="LinkedIn"
                        className="text-gray-300 hover:text-pgi-light-blue transition-colors"
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.95 }}
                      >
                        <svg
                          className="w-6 h-6 md:w-8 md:h-8"
                          fill="currentColor"
                          viewBox="0 0 24 24"
                          aria-hidden="true"
                        >
                          <path
                            fillRule="evenodd"
                            d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z"
                            clipRule="evenodd"
                          />
                        </svg>
                      </motion.a>
                      <motion.a
                        href="https://www.instagram.com/paragoninvestmentsglobal/"
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="Instagram"
                        className="text-gray-300 hover:text-pgi-light-blue transition-colors"
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.95 }}
                      >
                        <svg
                          className="w-6 h-6 md:w-8 md:h-8"
                          fill="currentColor"
                          viewBox="0 0 24 24"
                          aria-hidden="true"
                        >
                          <path
                            fillRule="evenodd"
                            d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"
                            clipRule="evenodd"
                          />
                        </svg>
                      </motion.a>
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}

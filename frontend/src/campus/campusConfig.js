import { useEffect } from 'react'

export const UNIVERSITY_NAME = 'Elsewedy University of Technology'

export const SYSTEMS = {
  sis: {
    code: 'SIS',
    name: 'Student Information System',
    summary: 'Registration, results, tuition and your student record.',
  },
  lms: {
    code: 'LMS',
    name: 'Learning Management System',
    summary: 'Courses, coursework, announcements and recent grades.',
  },
}

/** Sets the tab title and a light browser theme colour for the university pages. */
export function useCampusPage(title) {
  useEffect(() => {
    const previousTitle = document.title
    const themeColor = document.querySelector('meta[name="theme-color"]')
    const previousColor = themeColor?.content
    document.title = title
    themeColor?.setAttribute('content', '#FFFFFF')
    return () => {
      document.title = previousTitle
      if (previousColor) themeColor.setAttribute('content', previousColor)
    }
  }, [title])
}

import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { Card, Text, Title } from '@mantine/core'

import LoginForm from '@/components/os/login-form'
import styles from '@/components/os/os-shell.module.css'
import { getOsSession } from '@/lib/os-auth'

export const metadata: Metadata = {
  title: 'Login | Agung OS',
}

export default async function LoginPage() {
  const session = await getOsSession()

  if (session) {
    redirect('/os')
  }

  return (
    <main className={styles.loginPage}>
      <div className={styles.loginLayout}>
        <aside className={styles.loginBrand} aria-label="Agung OS">
          <div className={styles.loginBrandMark}>A</div>
          <div>
            <p className={styles.loginBrandName}>Agung OS</p>
            <p className={styles.loginBrandTagline}>A quiet place to think, build, and keep moving.</p>
          </div>
          <span className={styles.loginBrandFoot}>PERSONAL OPERATING SYSTEM</span>
        </aside>
        <Card component="section" className={styles.loginCard} aria-labelledby="login-title" padding="lg" radius="md" withBorder>
          <Text className={styles.eyebrow}>Welcome back</Text>
          <Title className={styles.loginTitle} id="login-title" order={1}>
            Sign in
          </Title>
          <Text className={styles.muted}>Continue to your personal workspace.</Text>

          <LoginForm />
        </Card>
      </div>
    </main>
  )
}

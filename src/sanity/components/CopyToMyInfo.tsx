'use client'

import {useState} from 'react'
import {Button, Card, Heading, Stack, Text} from '@sanity/ui'
import {useClient} from 'sanity'

import {apiVersion} from '@/sanity/env'
import {copyToMyInfo} from '@/sanity/lib/copyToMyInfo'

/** One-time step after the Studio was simplified. The Hub hides it once My info exists. */
export function CopyToMyInfo({onDone}: {onDone: () => void}) {
  const client = useClient({apiVersion})
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

  const copy = async () => {
    setBusy(true)
    setFailed(false)
    try {
      await copyToMyInfo(client)
      onDone()
    } catch {
      setFailed(true)
      setBusy(false)
    }
  }

  return (
    <Card tone="primary" border radius={3} padding={4}>
      <Stack gap={4}>
        <Heading as="h2" size={1}>
          One step left: move your text into My info
        </Heading>
        <Text size={1} muted>
          Copies your name, bios, links, jobs, and menu names as they are. The site stays the same. My info and the
          menu names stay locked until you do this.
        </Text>
        <div>
          <Button
            tone="primary"
            text={busy ? 'Moving…' : 'Move my text into My info'}
            loading={busy}
            disabled={busy}
            onClick={copy}
          />
        </div>
        {failed ? (
          <Text size={1} role="alert">
            That did not work. Nothing was changed. Try again.
          </Text>
        ) : null}
      </Stack>
    </Card>
  )
}

'use client'

import {useEffect, useState} from 'react'
import {EarthGlobeIcon} from '@sanity/icons/EarthGlobe'
import {HomeIcon} from '@sanity/icons/Home'
import {ImagesIcon} from '@sanity/icons/Images'
import {LaunchIcon} from '@sanity/icons/Launch'
import {PinIcon} from '@sanity/icons/Pin'
import {SearchIcon} from '@sanity/icons/Search'
import {BulbOutlineIcon} from '@sanity/icons/BulbOutline'
import {DocumentTextIcon} from '@sanity/icons/DocumentText'
import {UserIcon} from '@sanity/icons/User'
import {Box, Button, Card, Container, Flex, Grid, Heading, Spinner, Stack, Text} from '@sanity/ui'
import {useClient, useWorkspace} from 'sanity'
import {IntentLink, Link} from 'sanity/router'

import {apiVersion} from '@/sanity/env'
import {studioHubQuery, type StudioHubQueryResult} from '@/sanity/lib/studioHubQueries'

import {BulkPhotoUploader} from './BulkPhotoUploader'

type SectionLink = {
  id: string
  label: string
  icon: typeof HomeIcon
  structurePath?: string
}

const sectionLinks: SectionLink[] = [
  {id: 'homePage', label: 'Home', icon: HomeIcon},
  {id: 'projects', label: 'Work / Projects', icon: DocumentTextIcon, structurePath: 'projects'},
  {id: 'photosPage', label: 'Photos', icon: ImagesIcon},
  {id: 'aboutPage', label: 'About', icon: UserIcon, structurePath: 'about'},
  {id: 'skillsPage', label: 'Stack icons (on About)', icon: BulbOutlineIcon, structurePath: 'about'},
  {id: 'seoSettings', label: 'Site Settings', icon: SearchIcon},
]

function structureHref(basePath: string, item: SectionLink) {
  const root = `${basePath.replace(/\/$/, '')}/structure`
  if (item.id === 'skillsPage') {
    return `${root}/about/skillsPage`
  }
  return item.structurePath ? `${root}/${item.structurePath}` : `${root}/${item.id}`
}

export function StudioHub() {
  const client = useClient({apiVersion})
  const {basePath} = useWorkspace()
  const [revision, setRevision] = useState(0)
  const [data, setData] = useState<StudioHubQueryResult | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    async function load() {
      try {
        const fresh = client.withConfig({useCdn: false})
        const hub = await fresh.fetch<StudioHubQueryResult>(studioHubQuery, {}, {
          signal: controller.signal,
          perspective: 'drafts',
        })
        if (!controller.signal.aborted) {
          setData(hub)
          setFailed(false)
        }
      } catch {
        if (!controller.signal.aborted) setFailed(true)
      }
    }
    void load()
    return () => controller.abort()
  }, [client, revision])

  const refresh = () => {
    setFailed(false)
    setRevision((value) => value + 1)
  }

  const photos = data?.photos
  const needsAttention = Boolean(data?.hasPhotosDraft || (photos?.missingGps ?? 0) > 0)

  return (
    <Box padding={[3, 4, 5, 6]} style={{overflow: 'auto', height: '100%'}}>
      <Container width={2}>
        <Stack gap={5}>
          <Flex align="center" justify="space-between" gap={3} wrap="wrap">
            <Heading as="h1" size={4}>
              Studio Hub
            </Heading>
            <Flex gap={2} wrap="wrap">
              <Button
                as="a"
                href="/"
                target="_blank"
                rel="noopener noreferrer"
                text="View site"
                icon={EarthGlobeIcon}
                mode="ghost"
              />
              <Button
                as="a"
                href="/photos"
                target="_blank"
                rel="noopener noreferrer"
                text="View photos"
                iconRight={LaunchIcon}
                mode="bleed"
              />
            </Flex>
          </Flex>

          <BulkPhotoUploader onUploadsFinished={refresh} />

          {needsAttention ? (
            <Card tone="caution" border radius={3} padding={3}>
              <Stack gap={3}>
                <Heading as="h2" size={1}>
                  Needs attention
                </Heading>
                <Flex gap={2} wrap="wrap">
                  {data?.hasPhotosDraft ? (
                    <Button
                      as={IntentLink}
                      intent="edit"
                      params={{id: 'photosPage', type: 'photosPage'}}
                      mode="ghost"
                      text="Photos has unpublished draft changes — review & publish"
                    />
                  ) : null}
                  {(photos?.missingGps ?? 0) > 0 ? (
                    <Button
                      as={IntentLink}
                      intent="edit"
                      params={{id: 'photosPage', type: 'photosPage'}}
                      mode="ghost"
                      icon={PinIcon}
                      text={`${photos?.missingGps} photo${photos?.missingGps === 1 ? '' : 's'} missing GPS`}
                    />
                  ) : null}
                </Flex>
              </Stack>
            </Card>
          ) : null}

          <Stack gap={3}>
            <Heading as="h2" size={1}>
              Edit your site
            </Heading>
            <Grid gap={2} style={{gridTemplateColumns: 'repeat(auto-fill, minmax(11rem, 1fr))'}}>
              {sectionLinks.map((item) => (
                <Button
                  key={item.id}
                  as={Link}
                  href={structureHref(basePath, item)}
                  mode="ghost"
                  icon={item.icon}
                  text={item.label}
                />
              ))}
            </Grid>
            <Text size={1} muted>
              Publish when you are ready. The live site refreshes within about a minute.
            </Text>
          </Stack>

          <Stack gap={3}>
            <Heading as="h2" size={1}>
              Gallery overview
            </Heading>
            {failed ? (
              <Flex align="center" gap={3} wrap="wrap" role="status">
                <Text size={1} muted>
                  Could not load gallery stats.
                </Text>
                <Button text="Retry" mode="ghost" fontSize={1} onClick={refresh} />
              </Flex>
            ) : null}
            {!data && !failed ? (
              <Flex align="center" gap={2} role="status">
                <Spinner muted />
                <Text size={1} muted>
                  Loading gallery…
                </Text>
              </Flex>
            ) : null}
            {photos ? (
              <Stack gap={3}>
                <Text size={1} muted>
                  {photos.total} photo{photos.total === 1 ? '' : 's'} · {photos.withGps} with map pins
                  {photos.missingGps > 0 ? ` · ${photos.missingGps} missing GPS` : ''}
                </Text>
                {photos.recent.length > 0 ? (
                  <Flex gap={2} wrap="wrap">
                    {photos.recent.map((photo) => (
                      <Card
                        key={photo._key}
                        border
                        radius={2}
                        overflow="hidden"
                        style={{width: 72, height: 72, position: 'relative', flexShrink: 0}}
                      >
                        {photo.url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={`${photo.url}?w=144&h=144&fit=crop&auto=format`}
                            alt=""
                            width={72}
                            height={72}
                            loading="lazy"
                            style={{display: 'block', width: '100%', height: '100%', objectFit: 'cover'}}
                          />
                        ) : (
                          <Flex align="center" justify="center" height="fill">
                            <Text size={2}>
                              <ImagesIcon />
                            </Text>
                          </Flex>
                        )}
                        {!photo.hasGps ? (
                          <Box
                            style={{
                              position: 'absolute',
                              right: 4,
                              bottom: 4,
                              width: 8,
                              height: 8,
                              borderRadius: '50%',
                              background: 'var(--card-badge-caution-dot-color)',
                            }}
                            title="No GPS"
                          />
                        ) : null}
                      </Card>
                    ))}
                  </Flex>
                ) : (
                  <Text size={1} muted>
                    Uploaded photos will appear here.
                  </Text>
                )}
              </Stack>
            ) : null}
          </Stack>
        </Stack>
      </Container>
    </Box>
  )
}
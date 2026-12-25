/**
 * guide-panel.tsx: everything that isn't about one train or one trip: fares, first and last
 * trains, places, the airport, parking and more. First the list of topics, then one of them.
 */

import { ArrowLeft, ChevronRight } from "lucide-react"
import { Fares } from "@/components/guide/fares"
import { type OpenStation, Paragraphs } from "@/components/guide/guide-parts"
import { Hours } from "@/components/guide/hours"
import { Install } from "@/components/guide/install"
import { AirportList, ChangeList, ParkingList, PlaceList, StationList } from "@/components/guide/stations"
import { Credits } from "@/components/layout/credits"
import { GiftCityBus } from "@/components/metro/notes"
import { useText } from "@/hooks/use-text"
import { TOPICS, type Topic } from "@/lib/metro-link"
import { stations } from "@/lib/metro/metroData"

interface GuidePanelProps {
  topic: Topic | null
  today: string
  /** The station to start with in the fares: the one that was looked at last. */
  station: string
  onTopic: (topic: Topic | null) => void
  onStation: OpenStation
}

function StationButton({ id, onStation }: { id: string; onStation: OpenStation }) {
  const text = useText()
  return (
    <button type="button" className="btn btn-primary btn-tall" onClick={() => onStation(id)}>
      {text.openStation(text.name(stations[id]))}
    </button>
  )
}

function Content({ topic, today, station, onStation }: Omit<GuidePanelProps, "topic" | "onTopic"> & { topic: Topic }) {
  const text = useText()
  switch (topic) {
    case "fares":
      return <Fares start={station} />
    case "hours":
      return <Hours today={today} />
    case "stations":
      return <StationList onStation={onStation} />
    case "places":
      return <PlaceList onStation={onStation} />
    case "changing":
      return <ChangeList onStation={onStation} />
    case "airport":
      return <AirportList onStation={onStation} />
    case "gift":
      return (
        <>
          <Paragraphs lines={text.gift} />
          <GiftCityBus />
          <StationButton id="gift_city" onStation={onStation} />
        </>
      )
    case "stadium":
      return (
        <>
          <Paragraphs lines={text.stadium} />
          <StationButton id="motera_stadium" onStation={onStation} />
        </>
      )
    case "parking":
      return <ParkingList onStation={onStation} />
    case "tips":
      return (
        <dl className="space-y-4">
          {text.tips.map((tip) => (
            <div key={tip.title}>
              <dt className="text-[17px] leading-6 font-semibold">{tip.title}</dt>
              <dd className="mt-0.5 max-w-[62ch] text-[16px] leading-6">{tip.text}</dd>
            </div>
          ))}
        </dl>
      )
    case "phone":
      return <Install />
    case "about":
      return (
        <>
          <Paragraphs lines={text.aboutText} />
          <Credits names={text.credits} />
        </>
      )
  }
}

export function GuidePanel({ topic, onTopic, ...rest }: GuidePanelProps) {
  const text = useText()
  if (topic) {
    return (
      <section aria-label={text.topics[topic].title} className="animate-fade">
        <button type="button" className="btn -ml-3 px-3 pointer-coarse:h-11" onClick={() => onTopic(null)}>
          <ArrowLeft className="size-4" strokeWidth={2.5} aria-hidden />
          {text.views.guide}
        </button>
        <h2 tabIndex={-1} className="sign mt-1 mb-4 text-[28px] outline-none">
          {text.topics[topic].title}
        </h2>
        <div className="space-y-5">
          <Content topic={topic} {...rest} />
        </div>
      </section>
    )
  }
  return (
    <section aria-label={text.views.guide} className="animate-fade">
      <h2 tabIndex={-1} className="sign text-[28px] outline-none">
        {text.views.guide}
      </h2>
      <ul className="mt-3">
        {TOPICS.map((id) => (
          <li key={id} className="border-b border-border last:border-0">
            <button type="button" className="group flex w-full items-center justify-between gap-3 py-3 text-left" onClick={() => onTopic(id)}>
              <span>
                <span className="block text-[17px] leading-6 font-semibold group-hover:text-accent">{text.topics[id].title}</span>
                <span className="block text-[15px] leading-5 text-soft">{text.topics[id].text}</span>
              </span>
              <ChevronRight className="size-5 shrink-0 text-muted-foreground" strokeWidth={2} aria-hidden />
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

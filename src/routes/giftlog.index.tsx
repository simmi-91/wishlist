import { createFileRoute } from "@tanstack/react-router";

import { useState } from "react";
import { Col, Form, Row } from "react-bootstrap";
import { useGiftYears, useGifts, useOccasions, usePendingGifts } from "../hooks/useGiftlog.ts";
import {
    CHRISTMAS,
    findByName,
    latestChristmasWeek,
    readChristmasMode,
    registeredBetween,
    registeredSince,
    saveChristmasMode,
} from "../utils/giftlog.ts";
import GiftForm from "../components/GiftForm";
import GiftListFilters, { type GiftListFilterValues } from "../components/GiftListFilters";
import GiftYearList from "../components/GiftYearList";

// ProtectedRoute and the dark container come from the /giftlog layout
export const Route = createFileRoute("/giftlog/")({
    component: GiftlogRegisterRoute,
});

function GiftlogRegisterRoute() {
    const [christmas, setChristmas] = useState(readChristmasMode);
    const [year, setYear] = useState(new Date().getFullYear());
    const [filters, setFilters] = useState<GiftListFilterValues>({});
    const { data: years = [year] } = useGiftYears();
    const { registered, ...apiFilters } = filters;
    const given = useGifts({ year, status: "given", ...apiFilters });
    const pending = usePendingGifts();

    // Christmas mode: only what was registered in the latest Christmas week, whatever year the gifts are for.
    // Same query as the Christmas list in GiftForm, so it is fetched once
    const { data: occasions = [] } = useOccasions();
    const christmasOccasion = findByName(occasions, CHRISTMAS);
    const christmasGiven = useGifts({ occasion_id: christmasOccasion?.id, status: "given" });
    const christmasWeek = latestChristmasWeek();
    const christmasRegistered = (christmasGiven.data ?? []).filter(
        (gift) =>
            gift.occasion_id === christmasOccasion?.id &&
            registeredBetween(gift, christmasWeek.start, christmasWeek.end)
    );

    const givenGifts = (given.data ?? []).filter(
        (gift) => registered === undefined || registeredBetween(gift, registeredSince(registered))
    );
    const isFiltered = Object.values(filters).some((value) => value !== undefined);

    const changeChristmas = (on: boolean) => {
        setChristmas(on);
        saveChristmasMode(on);
    };

    return (
        <>
            <Row>
                {/* Same space below as the tables (.table / .gift-list margin-bottom) */}
                <Col className="mb-3">
                    <GiftForm christmas={christmas} onChristmasChange={changeChristmas} />
                </Col>
            </Row>

            {christmas ? (
                <Row>
                    <Col>
                        <h5 className="text-light">Registrert i romjula {christmasWeek.year}</h5>
                        <GiftYearList
                            gifts={christmasRegistered}
                            isLoading={christmasGiven.isLoading}
                            emptyText={`Ingen julegaver registrert 23.–31. desember ${christmasWeek.year}.`}
                        />
                    </Col>
                </Row>
            ) : (
                <>
                    <Row>
                        <Col>
                            <h5 className="text-light d-flex align-items-center gap-2">
                                Gitt i
                                <Form.Select
                                    size="sm"
                                    className="w-auto"
                                    aria-label="År"
                                    value={year}
                                    onChange={(e) => setYear(Number(e.target.value))}>
                                    {years.map((item) => (
                                        <option key={item} value={item}>
                                            {item}
                                        </option>
                                    ))}
                                </Form.Select>
                            </h5>
                            <GiftListFilters
                                filters={filters}
                                onChange={(changes) => setFilters((prev) => ({ ...prev, ...changes }))}
                            />
                            <GiftYearList
                                gifts={givenGifts}
                                isLoading={given.isLoading}
                                emptyText={isFiltered ? `Ingen gaver gitt i ${year} passer filteret.` : `Ingen gaver gitt i ${year}.`}
                            />
                        </Col>
                    </Row>

                    <Row>
                        <Col>
                            <h5 className="text-light">Ideer og på vei</h5>
                            <GiftYearList
                                gifts={pending.data}
                                isLoading={pending.isLoading}
                                emptyText="Ingen ideer eller gaver på vei."
                                mode="pending"
                            />
                        </Col>
                    </Row>
                </>
            )}
        </>
    );
}

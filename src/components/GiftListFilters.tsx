import { Col, Form, Row } from "react-bootstrap";

import { useOccasions, usePersons } from "../hooks/useGiftlog.ts";
import type { GiftFilters, GiftRole } from "../types/giftlog.ts";
import type { RegisteredWithin } from "../utils/giftlog.ts";

// Filters the list below the gift form. Occasion and person go to the API, «registered» is checked on the page
export type GiftListFilterValues = Pick<GiftFilters, "occasion_id" | "person_id" | "role"> & {
    registered?: RegisteredWithin;
};

type GiftListFiltersProps = {
    filters: GiftListFilterValues;
    onChange: (changes: Partial<GiftListFilterValues>) => void;
};

const REGISTERED_LABELS: Record<RegisteredWithin, string> = {
    today: "Registrert i dag",
    week: "Siste 7 dager",
    month: "Siste 30 dager",
};

const toNumber = (value: string) => (value ? Number(value) : undefined);

function GiftListFilters({ filters, onChange }: GiftListFiltersProps) {
    const { data: occasions = [] } = useOccasions();
    const { data: persons = [] } = usePersons();

    // Household first, then by name
    const sortedPersons = [...persons].sort(
        (a, b) => b.is_household - a.is_household || a.name.localeCompare(b.name, "nb")
    );
    const sortedOccasions = [...occasions].sort((a, b) => a.name.localeCompare(b.name, "nb"));

    return (
        <Row className="g-2 mb-2">
            <Col xs={6} md={3}>
                <Form.Select
                    size="sm"
                    aria-label="Anledning"
                    value={filters.occasion_id ?? ""}
                    onChange={(e) => onChange({ occasion_id: toNumber(e.target.value) })}>
                    <option value="">Alle anledninger</option>
                    {sortedOccasions.map((occasion) => (
                        <option key={occasion.id} value={occasion.id}>
                            {occasion.name}
                        </option>
                    ))}
                </Form.Select>
            </Col>
            <Col xs={6} md={3}>
                <Form.Select
                    size="sm"
                    aria-label="Registrert"
                    value={filters.registered ?? ""}
                    onChange={(e) => onChange({ registered: (e.target.value || undefined) as RegisteredWithin | undefined })}>
                    <option value="">Registrert når som helst</option>
                    {(Object.keys(REGISTERED_LABELS) as RegisteredWithin[]).map((within) => (
                        <option key={within} value={within}>
                            {REGISTERED_LABELS[within]}
                        </option>
                    ))}
                </Form.Select>
            </Col>
            <Col xs={6} md={3}>
                <Form.Select
                    size="sm"
                    aria-label="Person"
                    value={filters.person_id ?? ""}
                    onChange={(e) => onChange({ person_id: toNumber(e.target.value) })}>
                    <option value="">Alle personer</option>
                    {sortedPersons.map((person) => (
                        <option key={person.id} value={person.id}>
                            {person.name}
                        </option>
                    ))}
                </Form.Select>
            </Col>
            <Col xs={6} md={3}>
                <Form.Select
                    size="sm"
                    aria-label="Fra eller til"
                    value={filters.role ?? ""}
                    disabled={filters.person_id === undefined}
                    onChange={(e) => onChange({ role: (e.target.value || undefined) as GiftRole | undefined })}>
                    <option value="">Fra eller til</option>
                    <option value="giver">Fra</option>
                    <option value="recipient">Til</option>
                </Form.Select>
            </Col>
        </Row>
    );
}

export default GiftListFilters;

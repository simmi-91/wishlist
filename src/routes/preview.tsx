import { createFileRoute, Link } from "@tanstack/react-router";
import { ProtectedRoute } from "../auth/ProtectedRoute";

import { useToasts } from "../components/toastContext";
import type { WishlistItem } from "../types/wishlist";
import type { WishlistImageItem } from "../types/wishlistImage.ts";
import { useWishlist, useUpdateWishlistItem } from "../hooks/useWishlist";
import { formatDateOnly, formatDateAndTime } from "../utils/formatDate";

import Loading from "../features/Loading";
import { useState } from "react";
import { Container, Row, Col, Card, Button, ButtonGroup } from "react-bootstrap";

type StateFilter = "active" | "inactive" | "all";

const STATE_FILTERS: { value: StateFilter; label: string }[] = [
    { value: "active", label: "Active" },
    { value: "inactive", label: "Inactive" },
    { value: "all", label: "All" },
];

export const Route = createFileRoute("/preview")({
    component: () => (
        <ProtectedRoute>
            <PreviewRoute />
        </ProtectedRoute>
    ),
});

function PreviewRoute() {
    const { data: items, isLoading, isError, error } = useWishlist();
    const [stateFilter, setStateFilter] = useState<StateFilter>("active");
    const sortedItems =
        items
            ?.filter((item) => stateFilter === "all" || item.active === (stateFilter === "active" ? 1 : 0))
            .sort((a, b) => b.active - a.active || b.id - a.id) ?? [];

    const { addToast } = useToasts();
    const updateWish = useUpdateWishlistItem();

    const toggleState = async (item: WishlistItem) => {
        const newState = item.active === 1 ? 0 : 1;
        try {
            await updateWish.mutateAsync({
                id: item.id,
                data: { ...item, active: newState },
            });
            addToast({
                variant: "info",
                title: "State updated",
                message: `Toggled ${item.title} to ${newState === 1 ? "active" : "inactive"}`,
            });
        } catch (err) {
            const message = (err as Error)?.message ?? "Unknown error";
            addToast({
                variant: "danger",
                title: "Toggle failed",
                message,
            });
        }
    };

    function DisplayState(item: WishlistItem) {
        const color = item.active === 1 ? "success" : "secondary";
        const badgetext = item.active === 1 ? "Active" : "inactive";
        return (
            <Button variant={color} size="sm" className="mx-1" onClick={() => toggleState(item)}>
                {badgetext}
            </Button>
        );
    }

    function topImage(item: WishlistImageItem[]) {
        const url = item[0].url;
        return <Card.Img variant="top" src={url} />;
    }

    function imageRow(imageItems: WishlistImageItem[]) {
        const remainingImages = imageItems.slice(1);
        return (
            <Row className="g-2 p-2">
                {remainingImages.map((item) => (
                    <Col key={item.id} xs={4}>
                        <img
                            src={item.url}
                            alt={`${item.image_type} - ${item.path}`}
                            className="img-fluid rounded"
                            style={{ objectFit: "cover", height: "100px", width: "100%" }}
                        />
                    </Col>
                ))}
            </Row>
        );
    }

    function giftCard(item: WishlistItem) {
        const created = formatDateOnly(item.createdAt);
        const updated = formatDateAndTime(item.updated);
        const sortedImages = [...item.images].sort((a, b) => a.display_order - b.display_order);

        return (
            <Col key={item.id} xs={12} md={6} lg={4}>
                <Card className="wish-card mb-1 shadow h-100">
                    <Card.Header className="d-flex flex-row ">
                        <div className=" flex-grow-1">Id: {item.id}</div>
                        {DisplayState(item)}
                        <div className="align-content-center px-1">
                            <Link to={"/edit/$wishId"} params={{ wishId: String(item.id) }}>
                                <i className="bi bi-pencil-square"></i>
                            </Link>
                        </div>
                    </Card.Header>
                    {sortedImages.length > 0 ? topImage(sortedImages) : null}
                    <Card.Body>
                        <Card.Title>{item.title}</Card.Title>
                        <Card.Text
                            as="div"
                            dangerouslySetInnerHTML={{ __html: item.description }}
                        />
                    </Card.Body>
                    {sortedImages.length > 1 ? imageRow(sortedImages) : null}
                    <Card.Footer className="text-muted">
                        <small className="float-start">Created: {created}</small>
                        <small className="float-end">Updated: {updated}</small>
                    </Card.Footer>
                </Card>
            </Col>
        );
    }

    return (
        <Container>
            <Row className="text-center text-light p-2">
                <Col className="">
                    <h1>Preview of wishes</h1>
                    <ButtonGroup size="sm" aria-label="Show wishes">
                        {STATE_FILTERS.map((filter) => (
                            <Button
                                key={filter.value}
                                variant={stateFilter === filter.value ? "light" : "outline-light"}
                                aria-pressed={stateFilter === filter.value}
                                onClick={() => setStateFilter(filter.value)}>
                                {filter.label}
                            </Button>
                        ))}
                    </ButtonGroup>
                </Col>
            </Row>

            <Row>
                <Col>
                    {isLoading && <Loading text={"Loading wishlist…"} color={"light"} />}
                    {isError && (
                        <div className="text-danger text-center">
                            Error loading wishlist: {(error as Error)?.message ?? "Unknown error"}
                        </div>
                    )}
                </Col>
            </Row>

            {!isLoading && !isError && (
                <Row className="my-2 justify-content-center g-3">
                    {sortedItems.length > 0 ? (
                        sortedItems.map((item) => giftCard(item))
                    ) : (
                        <p className="text-light text-center">
                            {stateFilter === "all" ? "No items yet." : `No ${stateFilter} wishes.`}
                        </p>
                    )}
                </Row>
            )}
        </Container>
    );
}

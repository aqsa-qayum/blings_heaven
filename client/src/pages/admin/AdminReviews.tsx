import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Check, Trash2, Star, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { Review } from "@shared/schema";

export default function AdminReviews() {
  const { toast } = useToast();

  const { data: pendingReviews = [], isLoading } = useQuery<Review[]>({
    queryKey: ["/api/reviews/pending"],
  });

  const approveReviewMutation = useMutation({
    mutationFn: async (reviewId: string) => {
      return apiRequest("PUT", `/api/reviews/${reviewId}/approve`, {});
    },
    onSuccess: () => {
      toast({
        title: "Review approved",
        description: "The review is now visible to customers.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/reviews/pending"] });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to approve review. Please try again.",
        variant: "destructive",
      });
    },
  });

  const deleteReviewMutation = useMutation({
    mutationFn: async (reviewId: string) => {
      return apiRequest("DELETE", `/api/reviews/${reviewId}`, {});
    },
    onSuccess: () => {
      toast({
        title: "Review deleted",
        description: "The review has been removed.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/reviews/pending"] });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete review. Please try again.",
        variant: "destructive",
      });
    },
  });

  const StarRating = ({ rating }: { rating: number }) => {
    return (
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`w-4 h-4 ${star <= rating ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground"}`}
          />
        ))}
      </div>
    );
  };

  if (isLoading) {
    return (
      <div>
        <h1 className="text-3xl font-serif font-bold mb-8">Review Moderation</h1>
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <Card key={i}>
              <CardContent className="p-6 space-y-4 animate-pulse">
                <div className="h-4 bg-muted rounded w-3/4" />
                <div className="h-4 bg-muted rounded w-1/2" />
                <div className="h-4 bg-muted rounded w-2/3" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-serif font-bold">Review Moderation</h1>
        <Badge variant="secondary" data-testid="badge-pending-count">
          {pendingReviews.length} Pending
        </Badge>
      </div>

      {pendingReviews.length === 0 ? (
        <Card>
          <CardContent className="p-16 text-center">
            <AlertCircle className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
            <h3 className="text-xl font-semibold mb-2" data-testid="text-no-pending">
              No Pending Reviews
            </h3>
            <p className="text-muted-foreground">
              All reviews have been moderated. New reviews will appear here.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {pendingReviews.map((review) => (
            <Card key={review.id} data-testid={`card-review-${review.id}`}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="text-lg">
                      {review.customerName}
                    </CardTitle>
                    <p className="text-sm text-muted-foreground">
                      {review.customerEmail}
                    </p>
                  </div>
                  <div className="text-right">
                    <StarRating rating={review.rating} />
                    <p className="text-xs text-muted-foreground mt-1">
                      {review.createdAt ? new Date(review.createdAt).toLocaleDateString() : ''}
                    </p>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="text-sm font-medium text-muted-foreground mb-1">
                    Review Comment
                  </p>
                  <p className="text-base" data-testid={`text-comment-${review.id}`}>
                    {review.comment}
                  </p>
                </div>

                <div className="flex gap-2">
                  <Button
                    onClick={() => approveReviewMutation.mutate(review.id)}
                    disabled={approveReviewMutation.isPending}
                    className="flex-1"
                    data-testid={`button-approve-${review.id}`}
                  >
                    <Check className="w-4 h-4 mr-2" />
                    Approve
                  </Button>
                  <Button
                    variant="destructive"
                    onClick={() => deleteReviewMutation.mutate(review.id)}
                    disabled={deleteReviewMutation.isPending}
                    className="flex-1"
                    data-testid={`button-delete-${review.id}`}
                  >
                    <Trash2 className="w-4 h-4 mr-2" />
                    Delete
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

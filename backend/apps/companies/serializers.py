from rest_framework import serializers

from .models import Company, Position, ValuationRound

LIST_FIELDS = [
    'id', 'name', 'website', 'description', 'sector', 'focus_tags', 'status', 'hq', 'ceo',
    'latest_valuation_usd_bn', 'valuation_date', 'valuation_label', 'valuation_stale', 'legacy',
    'first_mark_date', 'step_up_x', 'revenue_usd_bn', 'revenue_metric', 'revenue_date', 'ev_rev_x',
    'growth', 'profitability', 'total_raised_usd_bn', 'founded', 'tracked_gp_ids', 'other_investors',
    'research_status', 'added_via', 'added_on', 'updated_on', 'last_change',
]


class CompanyListSerializer(serializers.ModelSerializer):
    """Compact row; the frontend filters and sorts the full universe client-side."""
    id = serializers.CharField(source='slug')
    tracked_gp_ids = serializers.SerializerMethodField()

    class Meta:
        model = Company
        fields = LIST_FIELDS

    added_on = serializers.SerializerMethodField()
    updated_on = serializers.SerializerMethodField()
    last_change = serializers.SerializerMethodField()

    def get_tracked_gp_ids(self, obj: Company) -> list[str]:
        return sorted(p.manager.slug for p in obj.positions.all())

    # "When was this added / last updated?" come from the change log (snapshot imports, refreshes, sweeps, manual adds),
    # plus profile and investor-sweep timestamps. Annotated in CompanyViewSet.get_queryset; empty when not annotated.
    def get_added_on(self, obj: Company) -> str:
        d = getattr(obj, 'first_added', None) or (obj.created_at.date() if obj.created_at else None)
        return d.isoformat() if d else ''

    def get_updated_on(self, obj: Company) -> str:
        dates = [getattr(obj, 'last_event', None)]
        dates += [t.date() for t in (obj.profile_updated_at, obj.investors_updated_at) if t]
        dates = [d for d in dates if d]
        return max(dates).isoformat() if dates else self.get_added_on(obj)

    def get_last_change(self, obj: Company) -> str:
        last = getattr(obj, 'last_event', None)
        if last and last.isoformat() == self.get_updated_on(obj):
            return (getattr(obj, 'last_event_detail', '') or getattr(obj, 'last_event_type', '') or '')[:160]
        if obj.investors_updated_at and obj.investors_updated_at.date().isoformat() == self.get_updated_on(obj):
            return 'Investor list updated'
        if obj.profile_updated_at and obj.profile_updated_at.date().isoformat() == self.get_updated_on(obj):
            return 'Business profile updated'
        return ''


class RoundSerializer(serializers.ModelSerializer):
    class Meta:
        model = ValuationRound
        fields = ['date', 'round', 'post_money_usd_bn', 'lead']


class PositionSerializer(serializers.ModelSerializer):
    firm_id = serializers.CharField(source='manager.slug')
    firm_name = serializers.CharField(source='manager.name')

    class Meta:
        model = Position
        fields = ['firm_id', 'firm_name', 'first_invest_year', 'entry_round', 'fund', 'lead', 'via',
                  'entry_post_usd_bn', 'markup_x']


class CompanyDetailSerializer(serializers.ModelSerializer):
    id = serializers.CharField(source='slug')
    valuation_history = RoundSerializer(source='rounds', many=True, read_only=True)
    gp_positions = PositionSerializer(source='positions', many=True, read_only=True)

    class Meta:
        model = Company
        exclude = ['slug', 'managers']


class HoldingSerializer(serializers.ModelSerializer):
    """A manager's position joined with the company's headline figures."""
    company_id = serializers.CharField(source='company.slug')
    name = serializers.CharField(source='company.name')
    sector = serializers.CharField(source='company.sector')
    status = serializers.CharField(source='company.status')
    latest_valuation_usd_bn = serializers.FloatField(source='company.latest_valuation_usd_bn')
    revenue_usd_bn = serializers.FloatField(source='company.revenue_usd_bn')
    legacy = serializers.BooleanField(source='company.legacy')
    valuation_stale = serializers.BooleanField(source='company.valuation_stale')

    class Meta:
        model = Position
        fields = ['company_id', 'name', 'sector', 'status', 'latest_valuation_usd_bn', 'revenue_usd_bn', 'legacy',
                  'valuation_stale', 'first_invest_year', 'entry_round', 'lead', 'via', 'entry_post_usd_bn', 'markup_x']

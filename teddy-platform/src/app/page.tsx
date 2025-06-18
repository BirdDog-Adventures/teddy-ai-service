import { 
  Box, 
  Typography, 
  Button, 
  Card, 
  CardContent, 
  Chip, 
  Alert,
  Container,
  Stack
} from '@mui/material';
import { 
  Home as HomeIcon, 
  Agriculture as AgricultureIcon,
  TrendingUp as TrendingUpIcon 
} from '@mui/icons-material';

export default function Home() {
  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Box sx={{ textAlign: 'center', mb: 6 }}>
        <Typography variant="h1" component="h1" gutterBottom>
          Welcome to Teddy Platform
        </Typography>
        <Typography variant="h5" color="text.secondary" sx={{ mb: 4 }}>
          Next-generation landowner platform for property management and revenue optimization
        </Typography>
        
        <Stack direction="row" spacing={2} justifyContent="center" sx={{ mb: 4 }}>
          <Button variant="contained" size="large" startIcon={<HomeIcon />}>
            Get Started
          </Button>
          <Button variant="outlined" size="large">
            Learn More
          </Button>
        </Stack>

        <Alert severity="info" sx={{ mb: 4 }}>
          🎉 Theme integration successful! BirdDog brand colors and typography are now active.
        </Alert>
      </Box>

      <Box 
        sx={{ 
          display: 'grid', 
          gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' },
          gap: 3,
          mb: 6 
        }}
      >
        <Card>
          <CardContent>
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
              <HomeIcon color="primary" sx={{ mr: 1 }} />
              <Typography variant="h6">Property Management</Typography>
            </Box>
            <Typography variant="body2" color="text.secondary">
              Efficiently manage your properties with our intuitive dashboard and comprehensive tools.
            </Typography>
            <Box sx={{ mt: 2 }}>
              <Chip label="Active" color="success" size="small" />
            </Box>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
              <AgricultureIcon color="primary" sx={{ mr: 1 }} />
              <Typography variant="h6">Agricultural Leases</Typography>
            </Box>
            <Typography variant="body2" color="text.secondary">
              Create, manage, and optimize agricultural leases with our streamlined workflow.
            </Typography>
            <Box sx={{ mt: 2 }}>
              <Chip label="Coming Soon" color="warning" size="small" />
            </Box>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
              <TrendingUpIcon color="primary" sx={{ mr: 1 }} />
              <Typography variant="h6">Revenue Analytics</Typography>
            </Box>
            <Typography variant="body2" color="text.secondary">
              Track performance and maximize revenue with AI-powered insights and recommendations.
            </Typography>
            <Box sx={{ mt: 2 }}>
              <Chip label="Beta" color="info" size="small" />
            </Box>
          </CardContent>
        </Card>
      </Box>

      <Box sx={{ textAlign: 'center' }}>
        <Typography variant="h4" gutterBottom>
          Typography Showcase
        </Typography>
        <Typography variant="h1" sx={{ mb: 1 }}>H1 - System Font (Obviously when added)</Typography>
        <Typography variant="h2" sx={{ mb: 1 }}>H2 - System Font (Obviously when added)</Typography>
        <Typography variant="h3" sx={{ mb: 1 }}>H3 - System Font (Obviously when added)</Typography>
        <Typography variant="body1" sx={{ mb: 1 }}>Body1 - Inter Regular</Typography>
        <Typography variant="body2" sx={{ mb: 1 }}>Body2 - Inter Regular</Typography>
        <Typography variant="caption" sx={{ mb: 1 }}>Caption - Inter Regular</Typography>
      </Box>
    </Container>
  );
}
